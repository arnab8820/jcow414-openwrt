# OpenWrt for JioFiber JCOW414 (`airoha/en7528`)

Clean, generic OpenWrt overlay built directly on **upstream `openwrt/openwrt`** (`main`, Linux `6.18`) and **`arnab8820/airoha_kernel`** (`en7528-epon-gpon` — unified `genl v3` xPON, OMCI/OAM, and EN7571 BoB stack).

* **Firmware downloads:** [GitHub Releases](https://github.com/arnab8820/jcow414-openwrt/releases)
* **Signed APK package feed:** `https://arnab8820.github.io/jcow414-openwrt/<tag>/`
* **Kernel source:** [`arnab8820/airoha_kernel`](https://github.com/arnab8820/airoha_kernel)

---

## Key Highlight: Generic xPON Configuration Interface

Unlike ISP-specific forks with hardcoded PON modes, VLANs, or vendor IDs, this build exposes a **unified, runtime-configurable xPON stack** (`xpon-agent` + `luci-app-xpon` over Generic Netlink v3) so you can configure the JCOW414 for **any compatible GPON or EPON ISP**:

* **No hardcoded ISP identity:** All fields default to empty (falling back to NVMEM / driver defaults) in `/etc/config/xpon`.
* **Runtime PON mode switching:** Switch between `gpon` and `epon` without rebuilding or reflashing (also accepts `xgspon`/`xepon` in the unified schema).
* **LuCI Web UI:** Configure everything under **Network → xPON** (`Status` & `Configuration`), including live optical power/temperature, registration/OAM/OMCI state, and mode/identity overrides.
* **CLI (`xponctl`):** Scriptable interface for `mode-set`, `config`, `preset`, `link-set`, `report-get/set`, `hw-status`, `crypto`, `tconts`, `gems`, `ploam-status`, `oam-status`, and `omci-status`.
* **All configurable parameters:**
  * **General / Mode:** `netdev`, `mode`, `onu_type`, `dying_gasp`
  * **GPON / OMCI:** `serial_number`, `vendor_id`, `password`, `reg_id`, `equipment_id`, `hw_version`, `sw_version_0`, `sw_version_1`, `omcc_version`, `veip_slot`, `olt_profile`, `olt_profile_force`, `omci_permissive`, `omci_fake`, `olt_reboot`
  * **EPON / CTC OAM:** `loid`, `loid_password`, `ctc_extension`
* **Optional userspace-only ISP presets (`/usr/share/xpon/presets.json`):** Starter templates for `generic`, `jio`, `airtel`, and `pmpl` with zero subscriber secrets included. Users fill in their own serial number, password, LOID, and WAN VLAN/protocol (IPoE/PPPoE) as required by their ISP.

```sh
# Examples
xponctl preset jio          # Apply Jio GPON template (then set your own SN/password)
xponctl preset airtel       # Apply Airtel GPON template (then set your own SN/password)
xponctl preset pmpl         # Apply PMPL EPON template (CTC OAM enabled)
xponctl status              # Live registration, carrier, and optical state
xponctl oam-status          # Live EPON OAM / CTC status
```

---

## Hardware & Support Status

| Component | Details |
| :--- | :--- |
| **SoC** | EcoNet / Airoha EN7528DU (`mipsel_24kc`, dual-core MIPS 24KEc) |
| **RAM / Flash** | 512 MB DDR3 / 256 MB SPI NAND (dual-bank `tclinux` + `tclinux_slave`) |
| **LAN Switch** | MediaTek MT7530 internal switch via DSA (`lan1`–`lan4` in `br-lan`, Bridge VLAN filtering) |
| **Wi-Fi 2.4 GHz** | MediaTek MT7603E (802.11b/g/n, includes `210-add-eeprom-upload.patch`) |
| **Wi-Fi 5 GHz** | MediaTek MT7615E / MT7663 (802.11a/n/ac, `rebb` firmware with `prefer_offload_fw=0`) |
| **Optical WAN** | Integrated EN7528 xPON MAC (`pon0`) + Airoha EN7571 BOSA controller |
| **USB / Storage** | USB 3.0, ext4/vfat/exfat/ntfs3, USB tethering (`rndis`/`ecm`/`ncm`/`ipheth`), Samba4 + `wsdd2` |
| **Package manager** | **`apk`** (signed with this repository's persistent ECDSA key) |

---

## Current Status & Notes

* **EPON verified live (PMPL, CTC OAM):** Full line throughput on cold boot — **`200/200`** (`10/10` trials) on `20×1472B` bursts, **`21.5 Mbps`** single-stream UL (`28.0 Mbps` 4-stream avg / `44.0 Mbps` peak sum), **`34.6 Mbps`** DL, **`+2.43 dBm`** TX power, and `EN7571` rogue latch clear (`0x0234`).
* **GPON live testing:** Compiles cleanly on the consolidated `en7528-epon-gpon` branch with zero hardcoded identities (including `vcc-disable-gpios` on `GPIO21` and Nokia/ALCL OMCC encryption handling), though **live GPON verification on this branch is still pending community testing** (please report results with `xponctl status` and redacted logs).
* **5 GHz DFS channels:** On MT7663 (`country='IN'`, `VHT80`), DFS channels (e.g. channel `56`) fail CAC (`DFS start_dfs_cac() failed, -1`). Use a non-DFS channel (`36`, `40`, `44`, `48`, or `149`).

### Technical Notes
* **GPIO21 BOSA TX VCC (`vcc-disable-gpios`):** On the JCOW414, `GPIO21` (`LED102` in stock `led.conf`) switches BOSA TX power (`LOW = ON`, `HIGH = OFF`). [en7528_jiofiber_jcow414.dts](target/linux/airoha/dts/en7528_jiofiber_jcow414.dts) declares `vcc-disable-gpios = <&pinctrl 21 GPIO_ACTIVE_HIGH>;` on `&xpon_phy` so TX power is enabled automatically when the PHY powers on (credit: [`UdayKhare09/jcow414-openwrt#21`](https://github.com/UdayKhare09/jcow414-openwrt/pull/21)). Previously leaving `GPIO21` floating caused a `~2.3 KB` EPON burst cliff, `0 µW` (`-40 dBm`) TX monitor readings, and `EN7571` rogue latch trips.
* **EN7571 EPON open-loop default (`96-jcow414-epon-open-loop`):** Because the JCOW414 shipped as a GPON router, its EN7571 flash lacks a factory open-loop EPON laser seed (`0x008 == 0xffffffff`). On first boot, `96-jcow414-epon-open-loop` sets `epon_open_loop=1` (persisted via `/etc/rc.local`) so EPON mode uses the driver's fallback seed (~`12.2 mA`, `+2.43 dBm`). Closed-loop DCL (`epon_open_loop=0`) also works once `GPIO21` is driven low; GPON mode continues to use normal calibration.

---

## First-Time Installation (from Stock Jio OS)

> [!CAUTION]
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
4. Default OpenWrt access: `http://192.168.1.1` (LuCI, no password by default).

---

## Upgrading OpenWrt

Flash **`*-squashfs-sysupgrade.bin`** via **LuCI → System → Backup / Flash Firmware** or SSH:

```sh
scp <image>-squashfs-sysupgrade.bin root@192.168.1.1:/tmp/
ssh root@192.168.1.1 "sysupgrade -v /tmp/openwrt-*-squashfs-sysupgrade.bin"
```

Your `/etc` UCI configuration (xPON settings, Wi-Fi, LAN/WAN, firewall) is preserved when keeping settings. User-installed `apk` packages must be reinstalled from the matching release feed after upgrading.

### Reverting to Stock Jio OS

Because Bank 2 (`tclinux_slave`) stays untouched:

```sh
en75_chboot factory
reboot
```

*(or `fw_setenv bootflag 1 && reboot`).*

---

## Installing Packages (`apk`)

Each release publishes a matching, signed APK feed on GitHub Pages containing curated optional packages built as `=m` (including `mwan3`, `luci-app-mwan3`, `pbr`, `luci-app-pbr`, `https-dns-proxy`, `luci-app-https-dns-proxy`, `stubby`, `adblock-fast`, `banip`, `wireguard-tools`, `openvpn-mbedtls`, `zerotier`, `miniupnpd-nftables`, `ddns-scripts`, `etherwake`, `nlbwmon`, `vnstat2`, `curl`, `iperf3`, `tcpdump-mini`, `ethtool`, `htop`, `irqbalance`, `openssh-sftp-server`).

```sh
apk update
apk add mwan3 luci-app-mwan3
apk add https-dns-proxy luci-app-https-dns-proxy
```

> **Warning:** Do **not** run `apk upgrade` on custom builds. Always upgrade firmware via `sysupgrade.bin`.

---

## Release & CI Setup

See [RELEASE_SETUP.md](RELEASE_SETUP.md) for the GitHub Actions (`prod` branch), ECDSA APK signing secrets, and GitHub Pages feed configuration.

---

## Credits & Acknowledgments

* **[OpenWrt Project](https://openwrt.org/):** Upstream base operating system, toolchain, and package ecosystem.
* **Matheus Sampaio Queiroga ([@Sirherobrine23](https://github.com/Sirherobrine23))** and **Cristian Papa:** Refactored upstream `airoha_kernel` unified xPON/BoB/PHY architecture.
* **[JFxploit](https://github.com/JFC-Group/JFxploit) (JFC-Group):** Remote root telnet access on stock Jio OS without disassembly.
* **Community JCOW414 contributors:** Anand ([@Asjohn720](https://github.com/Asjohn720)), [@zke-7D6](https://github.com/zke-7D6), [@gpsarathy](https://github.com/gpsarathy), [@UdayKhare09](https://github.com/UdayKhare09), [@pranavkhare11](https://github.com/pranavkhare11), [@amankrokx](https://github.com/amankrokx), and [@SwastikGorai](https://github.com/SwastikGorai).
