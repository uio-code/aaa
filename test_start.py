from playwright.sync_api import sync_playwright

def test_start():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.on("console", lambda msg: print(f"Console: {msg.text}"))
        page.on("pageerror", lambda err: print(f"Page Error: {err}"))

        page.goto("http://localhost:8000/c.html")
        page.wait_for_timeout(1000)
        print("Clicking start button...")
        page.locator("#start-btn").click()
        page.wait_for_timeout(1000)
        print("Done.")
        browser.close()

if __name__ == "__main__":
    test_start()
