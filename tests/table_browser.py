"""Exercise the shared lobby transport over native WebRTC using local signaling."""
import asyncio
from pathlib import Path
from playwright.async_api import expect


async def check_tables(browser, url):
    ctx = await browser.new_context(viewport={"width": 1280, "height": 800})
    try:
        # Supply the PeerJS constructor overload, open state and once method
        # missing from the test double. No production networking is replaced.
        fixture = Path(__file__).with_name("native-rtc-peer-browser.js").read_text(encoding="utf-8")
        await ctx.add_init_script(script=fixture + """
        globalThis.Peer = class extends globalThis.Peer {
            constructor(id) {
                super(typeof id === 'string' ? id : undefined)
                this.open = true
            }
            once(k, f) {
                let called = false
                this.on(k, x => { if (!called) { called = true; f(x) } })
            }
        }
        """)
        host, guest = await ctx.new_page(), await ctx.new_page()
        for page in [host, guest]:
            page.set_default_timeout(12000)
        await host.goto(url + "spielesammlung.html")
        await host.locator('[data-game="chess"]').click()
        await host.fill("#hostName", "Host")
        await host.click("#host button")
        link = await host.locator("input[readonly]").input_value()
        await guest.goto(link)
        await guest.fill("#guest", "Gast")
        await guest.click("#join button")
        await host.click("[data-act=begin]:enabled")
        for page, first, last in [(host,52,36), (guest,12,28)]:
            await page.click(f'[data-cell="{first}"].pick')
            await page.click(f'[data-cell="{last}"].target')
        await expect(host.locator('[data-cell="62"].pick')).to_be_visible()
        host.once("dialog", lambda dialog: asyncio.create_task(dialog.accept()))
        await host.click("[data-act=lobby]")
        await host.select_option("#choice", "ships")
        await host.click("[data-act=begin]")
        await host.click("[data-act=ready]")
        await guest.click("[data-act=ready]")
        await host.wait_for_selector('[data-fire="22"]')
        await guest.wait_for_selector(".waters")
        await expect(guest.locator("[data-fire]")).to_have_count(0)
        await expect(guest.locator(".waters>div:last-child .hull")).to_have_count(30)
        await expect(guest.locator(".waters>div:first-child .hull")).to_have_count(0)
        await host.click('[data-fire="22"]')
        await expect(guest.locator(".log")).to_contain_text("C3")
        host.once("dialog", lambda dialog: asyncio.create_task(dialog.accept()))
        await host.click("[data-act=lobby]")
        await host.select_option("#choice", "city")
        await host.fill("#newCategory", "Serienfigur")
        await host.press("#newCategory", "Enter")
        await expect(guest.locator(".fieldChips")).to_contain_text("Serienfigur")
        await host.click('[data-remove-field="0"]')
        await expect(guest.locator(".fieldChips > span")).to_have_count(3)
        await expect(guest.locator("[data-remove-field]")).to_have_count(0)
        await host.click("[data-act=begin]")
        await expect(guest.locator(".tableinput").last).to_contain_text("Serienfigur")
        await expect(host.locator(".tableinput").first).to_contain_text("Land")
        print("PASS tables: custom categories", flush=True)
        print("PASS tables: native RTC, chess, mode switch and ship privacy", flush=True)
    finally:
        await ctx.close()
