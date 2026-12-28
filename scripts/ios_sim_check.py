# Mobile Safari in the iOS Simulator against the PUBLIC live site, with the built-in sample drawing only.
import json, subprocess, time, os
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.safari.options import Options
os.makedirs("shots", exist_ok=True)
def sim(*a): return subprocess.run(["xcrun", "simctl", *a], capture_output=True, text=True, check=True).stdout
devs = json.loads(sim("list", "devices", "available", "-j"))["devices"]
phones = [(rt, d) for rt, l in devs.items() if "iOS" in rt for d in l if d["name"].startswith("iPhone")]
pref = [p for p in phones if p[1]["name"].startswith("iPhone SE")] + [p for p in phones if "Pro" not in p[1]["name"]]
rt, dev = (pref or phones)[-1] if not pref else pref[0]
print("device", dev["name"], rt)
try: sim("boot", dev["udid"])
except Exception as e: print(e)
sim("bootstatus", dev["udid"], "-b")
o = Options()
o.set_capability("platformName", "iOS")
o.set_capability("safari:useSimulator", True)
o.set_capability("safari:deviceUDID", dev["udid"])
d = webdriver.Safari(options=o)
try:
    d.get("https://sumeet-vastu.pages.dev/")
    time.sleep(8)
    def report(label):
        r = d.execute_script("""const h = window.visualViewport ? visualViewport.height : innerHeight;
          return [innerWidth, innerHeight, Math.round(h), (document.querySelector('meta[name=app-version]')||{}).content,
          ...[...document.querySelectorAll('#actions button')].filter(b=>b.offsetParent).map(b=>{const r=b.getBoundingClientRect();return [b.textContent.trim(), Math.round(r.top), Math.round(r.bottom), r.bottom <= h + 1]})]""")
        print(label, r)
    def shot(name):
        sim("io", dev["udid"], "screenshot", "shots/" + name + ".png")
    report("step 1 empty"); shot("step1-empty")
    d.find_element(By.CSS_SELECTOR, "#sample-btn").click(); time.sleep(6)
    report("step 1 sample"); shot("step1-drawing")
    d.find_element(By.CSS_SELECTOR, "#actions button:last-child").click(); time.sleep(5)
    report("step 2"); shot("step2")
    d.find_element(By.CSS_SELECTOR, "#actions button:last-child").click(); time.sleep(5)
    report("step 3"); shot("step3")
finally:
    d.quit()
