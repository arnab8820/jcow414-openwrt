# GitHub Actions + GitHub Pages Release Setup (`prod` branch)

This overlay repository builds generic **OpenWrt for JioFiber JCOW414 (`airoha/en7528`)**, publishes firmware images to **GitHub Releases**, and hosts the matching signed **APK repository** on **GitHub Pages**.

---

## 1. One-Time GitHub Repository Setup

1. Create (or choose) your GitHub repository (e.g. `arnab8820/jcow414-openwrt`) and push this `generic-jcow414/` directory as the root of the repo.
2. Create the **`prod`** branch as your finalized release branch:
   ```bash
   git init -b prod
   git add .
   git commit -m "Initial prod overlay with GitHub Actions & curated =m packages"
   git remote add origin git@github.com:<owner>/<repo>.git
   git push -u origin prod
   ```
3. Generate **one persistent APK ECDSA signing keypair** (keep `private-key.pem` secret — **never** commit it):
   ```bash
   openssl ecparam -name prime256v1 -genkey -noout -out private-key.pem
   openssl ec -in private-key.pem -pubout -out public-key.pem
   ```
4. Add repository secrets under **Settings → Secrets and variables → Actions**:
   * `APK_PRIVATE_KEY` → full contents of `private-key.pem`
   * `APK_PUBLIC_KEY` → full contents of `public-key.pem`
5. Under **Settings → Actions → General → Workflow permissions**, enable **Read and write permissions**.
6. After your first tagged release creates the `gh-pages` branch, enable **Settings → Pages**:
   * **Source:** Deploy from a branch
   * **Branch:** `gh-pages` / `/ (root)`

---

## 2. Pinned Commits (Direct Upstream OpenWrt Base)

The workflow builds directly on **upstream `openwrt/openwrt`** (no dependency on `UdayKhare09/jcow414-openwrt`) using the minimal audited overlay inside this repo:

* `OPENWRT_REPO`: `https://github.com/openwrt/openwrt.git` @ `adf5df19888d2f6a7a1bc450388e7718361efd3b`
* `AIROHA_KERNEL_REPO`: `https://github.com/arnab8820/airoha_kernel.git` @ `jcow414-v1.0.0-rc1` (`ff4252a14541e7a166104aa46fb4384ee913eb53`)
* `FEED_PACKAGES_REF`: `d8a1dd76bd40dc24ae129558546ed51892c25a97`
* `FEED_LUCI_REF`: `4bba07fc648d4f5f115473231b284b5c4b745194`

### Audited Overlay Contents
* **Target & subtarget:** `target/linux/airoha/{Makefile,base-files/lib/functions/econet.sh,base-files/sbin/en75_chboot}`, `target/linux/airoha/en7528/{target.mk,config-6.18,base-files/...}` (incl. `platform.sh`, `01_leds`, `02_network`, `95-mt7663-rebb`, `96-jcow414-epon-open-loop`)
* **Image & DTS:** `target/linux/airoha/image/{Makefile,en7528.mk,tclinux-trx.sh}` and `target/linux/airoha/dts/{en7528.dtsi,en7528_jiofiber.dtsi,en7528_jiofiber_jcow414.dts}`
* **Packages & fixes:** `package/utils/airoha/{xpon-agent,luci-app-xpon}` (`genl v3` + presets) and `package/kernel/mt76/patches/210-add-eeprom-upload.patch` (MT7603E EN7528 init hang fix)
* **Build-time targeted patch (applied cleanly on upstream, keeping upstream's newer files intact):**
  * `package/network/config/wifi-scripts/files/usr/share/hostap/common.uc`: fixes `wdev_set_up()` with `NLM_F_ACK` + `return rtnl.error()` (STA mode fix)
  * *(Upstream `adf5df1+` already removed the 4 obsolete `NFT_CORE` kmods from `include/netfilter.mk` and includes the collision-free `04_set_netdev_label`.)*

---

## 3. Cutting a Release

* **Dry-run CI build:** push any commit to `prod` (builds firmware + APKs, checks kernel ≤ 4 MiB, uploads workflow artifact for 14 days — does **not** touch GitHub Pages or Releases).
* **Publish a Release Candidate or Stable Release:**
  ```bash
  git tag v1.0.0-rc1
  git push origin prod v1.0.0-rc1
  ```
  This automatically:
  1. Builds firmware + all `=m` packages signed with your persistent keypair.
  2. Publishes the APK repo to `https://<owner>.github.io/<repo>/v1.0.0-rc1/`.
  3. Creates GitHub Release `v1.0.0-rc1` (marked **prerelease** for `-rc` / `-beta` tags) with `.trx`, `sysupgrade.bin`, `initramfs-kernel.bin`, `manifest`, `profiles.json`, and `sha256sums`.

---

## 4. GitHub Pages Storage Limit

GitHub Pages enforces a **1 GB** published site limit. Because only the curated `=m` packages in `generic.defconfig` are built (not `CONFIG_ALL_KMODS=y`), each release feed is compact. Periodically prune older release directories from the `gh-pages` branch (keep the latest ~3–5 active releases); older firmware images remain permanently archived under **GitHub Releases**.
