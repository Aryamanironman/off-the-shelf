import os, sys, time, json
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:4180"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "shots")
os.makedirs(OUT, exist_ok=True)

def wait_server():
    import urllib.request
    for _ in range(60):
        try:
            urllib.request.urlopen(URL, timeout=1)
            return
        except Exception:
            time.sleep(0.5)
    raise SystemExit("server not up")

wait_server()

with sync_playwright() as p:
    browser = p.chromium.launch()
    report = {}
    for name, viewport, mobile in [("desktop", {"width": 1440, "height": 900}, False), ("mobile", {"width": 390, "height": 844}, True)]:
        ctx = browser.new_context(viewport=viewport, device_scale_factor=1, is_mobile=mobile, has_touch=mobile)
        page = ctx.new_page()
        errors = []
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type in ("error",) else None)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        failed = []
        page.on("requestfailed", lambda r: failed.append(f"{r.url} {r.failure}"))
        page.goto(URL, wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(2200)
        shot = os.path.join(OUT, f"{name}.png")
        page.screenshot(path=shot)
        info = page.evaluate("""() => ({
            scrollW: document.documentElement.scrollWidth,
            innerW: window.innerWidth,
            fonts: {
                serif: document.fonts.check('16px "Instrument Serif"'),
                sans: document.fonts.check('16px "Inter Tight"'),
                mono: document.fonts.check('16px "IBM Plex Mono"')
            },
            title: document.title,
            caption: document.querySelector('.cap-title')?.textContent || '',
            tapesVisible: [...document.querySelectorAll('.tape')].filter(e => e.style.visibility !== 'hidden').length,
            overlap: (() => {
                const c = document.querySelector('.caption')?.getBoundingClientRect();
                const f = document.querySelector('.foot')?.getBoundingClientRect();
                const s = document.querySelector('.shelf')?.getBoundingClientRect();
                const t = document.querySelector('.tabs')?.getBoundingClientRect();
                return {captionBottom: c?.bottom, footTop: f?.top, shelfBottom: s?.bottom, tabsTop: t?.top};
            })()
        })""")
        report[name] = {"info": info, "errors": list(errors), "failed": list(failed)}

        # interact: next + detail open
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(1100)
        page.screenshot(path=os.path.join(OUT, f"{name}-next.png"))
        if mobile:
            page.locator(".playring").click(force=True)
        else:
            page.locator(".playring").click()
        page.wait_for_timeout(2300)
        page.screenshot(path=os.path.join(OUT, f"{name}-detail.png"))
        dlg = page.locator('[role="dialog"]')
        report[name]["detailVisible"] = dlg.count() > 0 and dlg.first.is_visible()
        report[name]["detailTitle"] = page.locator(".d-title").first.text_content() if dlg.count() else None
        page.keyboard.press("Escape")
        page.wait_for_timeout(1100)
        report[name]["detailClosed"] = page.locator('[role="dialog"]').count() == 0
        report[name]["errorsAfter"] = list(errors)
        ctx.close()
    browser.close()

print(json.dumps(report, indent=2))
