"""Offline portrait tests for the HACS bundle. Uses only synthetic data."""
import functools
import http.server
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PHONES = [(320, 568), (375, 667), (390, 844), (430, 932), (500, 900)]
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()


def demo(page, name):
    page.goto(f'http://127.0.0.1:{server.server_port}/tests/{name}.html?bundle')
    # Home Assistant collapses its sidebar on phones.
    page.add_style_tag(content='body{padding-left:0}.demo-label{display:none}')
    page.wait_for_function('window.dashboard && !dashboard._busy && !dashboard._heatingBusy')
    return page.locator('home-dashboard')


def check_fit(root, selectors, width):
    issues = root.locator(selectors).evaluate_all('''elements => elements.filter(el =>
        el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1
    ).map(el => [el.className,el.textContent.slice(0,40),el.clientWidth,el.scrollWidth])''')
    assert not issues, (width, issues)


def snapshot(page, name, width):
    if width == 390 and os.environ.get('PHONE_SCREENSHOTS'):
        page.screenshot(path=Path(os.environ['PHONE_SCREENSHOTS']) / (name+'.png'), full_page=True)


try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
        page = browser.new_page(has_touch=True, is_mobile=True, viewport={'width':390,'height':844})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        root = demo(page, 'demo')
        page.wait_for_function('dashboard._data.prices?.length === 192')
        page.evaluate("""()=>{
            dashboard._config.rooms[2][0]='Wintergarten';
            dashboard._config.rooms[3][0]='Gästezimmer';
            mockHass.states['sensor.demo_room_1_co2'].state='1250';
            dashboard._data.hourly.forEach(f=>f.temperature=-10.4);
            dashboard._render();
        }""")
        for width, height in PHONES:
            page.set_viewport_size({'width':width,'height':height})
            previous = 0
            for tile in ['climate','pv','price','car','weather','radar','calendar']:
                box = root.locator('#'+tile).bounding_box()
                assert box['width'] >= width-24 and box['y'] >= previous, (width,tile,box)
                previous = box['y']+box['height']
            assert root.locator('.room').count() == 12
            assert root.locator('.hours>div').count() == 6
            assert root.locator('.days>div').count() == 5
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            check_fit(root, '.tile,.room,.room>*,.pm25-range small,.hours>div,.energy-values>div,.energy-cost-values>div,.calendar .event>*', width)
            snapshot(page, 'home', width)
        root.locator('.price-open').tap()
        assert root.locator('dialog').is_visible()
        root.locator('.price-close').tap()
        for width,height in [(501,900),(600,1024),(844,390),(1024,768)]:
            page.set_viewport_size({'width':width,'height':height})
            assert root.locator('.grid').evaluate('e=>getComputedStyle(e).gridTemplateColumns.split(" ").length') == (2 if width<=760 else 3)

        root = demo(page, 'heating-demo')
        page.wait_for_function('dashboard._heatingHistory')
        for width, height in PHONES:
            page.set_viewport_size({'width':width,'height':height})
            check_fit(root, '.automation-item,.thermostat,.thermostat>.heading,.heating-legend', width)
            assert root.locator('.automation-item').count() == 4
            assert root.locator('.heating-chart').count() == 4
            assert root.locator('.automation-status').evaluate('e=>getComputedStyle(e).gridTemplateColumns.split(" ").length') == 2
            assert root.locator('.thermostat').first.bounding_box()['width'] >= width-24
            snapshot(page, 'heating', width)

        demo(page, 'demo')
        page.evaluate("""()=>{
            const chart=document.createElement('home-dashboard-battery-chart');
            chart.setConfig({soc_entity:'sensor.demo_storage_soc', price_entity:'sensor.demo_current_price'});
            dashboard.replaceWith(chart);
            chart.hass=mockHass;
        }""")
        battery = page.locator('home-dashboard-battery-chart')
        for width, height in PHONES:
            page.set_viewport_size({'width':width,'height':height})
            battery.locator('[data-view="grid"]').tap()
            battery.locator('[data-view="house"]').tap()
            check_fit(battery, 'ha-card,.legend,.controls,button,.card-heading', width)
            assert battery.locator('button').evaluate_all('els=>els.every(e=>e.offsetHeight>=44 && e.offsetWidth>=44)')
            assert battery.locator('svg').bounding_box()['width'] >= width-32
            snapshot(page, 'battery', width)
        assert not errors, errors
        browser.close()
        print('PASS: phone portrait layout, price dialog, heating and battery controls')
finally:
    server.shutdown()
