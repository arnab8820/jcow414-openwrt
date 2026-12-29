# OpenWrt for JioFiber JCOW414 (`airoha/en7528`)

Clean, generic OpenWrt overlay built directly on **upstream `openwrt/openwrt`** (`main`, Linux `6.18`) and **`arnab8820/airoha_kernel`** (`en7528-epon-gpon` — unified GPON/OMCI + EPON/CTC OAM + EN7571 BoB stack), with no hardcoded ISP credentials.

* **Firmware downloads:** [GitHub Releases](https://github.com/arnab8820/jcow414-openwrt/releases)
* **Signed APK package feed:** `https://arnab8820.github.io/jcow414-openwrt/<tag>/`
* **Kernel source:** [`arnab8820/airoha_kernel`](https://github.com/arnab8820/airoha_kernel)

---

## Hardware & Support Status

| Component | Details |
| :--- | :--- |
| **SoC** | EcoNet / Airoha EN7528DU (`mipsel_24kc`, dual-core MIPS 24KEc) |
| **Switch** | MT7530 DSA (`lan1`–`lan4` in `br-lan`, Bridge VLAN filtering) |
| **Wi-Fi 2.4 GHz** | MediaTek MT7603E (`210-add-eeprom-upload.patch` included) |
| **Wi-Fi 5 GHz** | MediaTek MT7615E / MT7663 (`rebb` firmware, `prefer_offload_fw=0`) |
| **Optical WAN** | EN7528 xPON MAC (`pon0`) + EN7571 BOSA (`gpon` / `epon` runtime-switchable) |
| **USB / Storage** | USB 3.0, ext4/vfat/exfat/ntfs3, USB tethering (`rndis`/`ecm`/`ncm`/`ipheth`), Samba4 + `wsdd2` |
| **Package manager** | **`apk`** (signed with this repository's persistent ECDSA key) |

### ISP Status
* **PMPL / CTC EPON:** Verified live (registration, CTC OAM, internet, Wi-Fi AP/STA, USB/SMB).
* **JioFiber / Airtel GPON:** Compiles cleanly with zero hardcoded identities; live GPON testing on this consolidated branch is community-verified during RC testing.

---

## First-Time Installation (from Stock Jio OS)

> **Dual-Bank Safety Rule:** Always write to **Bank 1 (`tclinux`) ONLY**.
> **Never** flash or erase `mtd0` (bootloader), `mtd1` (romfile), or `tclinux_slave` (Bank 2 stock Jio OS).

1. Gain root telnet access on stock Jio OS using [JFxploit](https://github.com/JFC-Group/JFxploit).
2. Download `*-squashfs-tclinux.trx` from [Releases](https://github.com/arnab8820/jcow414-openwrt/releases) and verify its `sha256sums`.
3. Host the `.trx` file over LAN (`python3 -m http.server 8000`) and flash from the router shell:
   ```sh
   wget http://<PC_IP>:8000/<image>-squashfs-tclinux.trx -O /tmp/fw.trx
   mtd -f write /tmp/fw.trx tclinux
   /usr/bin/sys bootflag swap
   reboot
   ```
4. Default OpenWrt access: `http://192.168.1.1` (LuCI).

---

## Upgrading OpenWrt

Flash **`*-squashfs-sysupgrade.bin`** via **LuCI → System → Backup / Flash Firmware** or SSH:

```sh
scp <image>-squashfs-sysupgrade.bin root@192.168.1.1:/tmp/
ssh root@192.168.1.1 "sysupgrade -v /tmp/openwrt-*-squashfs-sysupgrade.bin"
```

Your `/etc` UCI configuration is preserved when keeping settings. User-installed `apk` packages must be reinstalled from the matching release feed after a `sysupgrade`.

### Reverting to Stock Jio OS

Because Bank 2 (`tclinux_slave`) stays intact:

```sh
en75_chboot factory
reboot
```

*(or `fw_setenv bootflag 1 && reboot`).*

---

## Installing Packages (`apk`)

This image includes a signed, version-pinned APK feed hosted on GitHub Pages with curated optional packages built as `=m` (including `mwan3`, `luci-app-mwan3`, `pbr`, `https-dns-proxy`, `luci-app-https-dns-proxy`, `adblock-fast`, `banip`, `wireguard`, `openvpn`, `zerotier`, `stubby`, `ddns-scripts`, `miniupnpd-nftables`, `nlbwmon`, `vnstat2`, `iperf3`, `htop`, `curl`, `ethtool`, `tcpdump-mini`, `openssh-sftp-server`).

```sh
apk update
apk add mwan3 luci-app-mwan3
apk add https-dns-proxy luci-app-https-dns-proxy
```

> **Warning:** Do **not** run `apk upgrade` on custom builds. Always upgrade firmware using `sysupgrade.bin`.

---

## Configuring xPON

No ISP identity is hardcoded. Configure PON mode (`gpon`/`epon`) and credentials under **LuCI → Network → xPON**, or via CLI (`xponctl`). Userspace-only ISP templates live at `/usr/share/xpon/presets.json` (`generic`, `jio`, `airtel`, `pmpl`).

## Release & CI Setup

See [RELEASE_SETUP.md](RELEASE_SETUP.md) for GitHub Actions (`prod` branch), signing key secrets, and GitHub Pages configuration.
