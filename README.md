# Smart Island Guardian · الحارس الذكي للجزيرة

**IoT + Agentic AI dashboard on Cumulocity that predicts problems on a tourist island and acts on the devices before they happen.**
Built for the *Cumulocity × Red Sea Global Agentic AI Bootcamp*.

**Bothynah Salem Alsnany** · [LinkedIn](https://www.linkedin.com/in/bothynah-alsnany)

> نحمي طبيعة الجزيرة اليوم… لغدٍ أكثر استدامة
> Protecting the island’s nature today, for a more sustainable tomorrow.

### [Open the live demo](https://bothynah-alsnany.github.io/smart-island-guardian/demo/)

Click the animation or the link to try it yourself. A one-minute guided tour starts by itself: the agent forecasts, spots anomalies, refills the reservoir on its own, and sends an approved command to a device.

[![The AI agent at work: click to open the live demo](docs/demo/agent-tour.gif)](https://bothynah-alsnany.github.io/smart-island-guardian/demo/)

---

## The problem · المشكلة

An island resort faces three everyday risks:

| Risk | Example |
|---|---|
| Pests near guest areas | Mosquitoes and animals around villas, gardens and storage |
| Water & soil | Reservoir running low, nursery soil drying out |
| Restricted access | Forced doors, device tampering, forged permits |

Manual rounds find these problems **after** they happen.

## The solution · الحل

Nine IoT devices send live data to **Cumulocity IoT**. On top of it, an **Agentic AI layer** watches every sensor, predicts problems, proposes an action and **sends the command to the device**: on its own for safe, routine tasks, and after a person approves for everything else.

```
Sense → Predict → Detect → Recommend → Act (auto or approved) → Command sent to device → Logged
```

![System flow](docs/screenshots/system-flow%20(2).png)

## Graduated autonomy · التحكم المتدرج

The agent does not act alone on everything.

| Action | Device command | Needs approval? |
|---|---|---|
| Refill the reservoir | `START_REFILL_PUMP` | **No, runs automatically** |
| Irrigate the nursery | `START_IRRIGATION 20` | Yes |
| Spray mosquitoes | `ACTIVATE_MISTING NE` | Yes |
| Service the animal trap | `TRAP_SERVICE_MODE ON` | Yes |
| Escalate an old critical alarm | Acknowledge + log | Yes |

An **Auto mode** switch lets the team pause automatic actions, so that every action waits for approval. The switch is saved in Cumulocity, so it applies to the whole team. If an automatic command cannot be sent, the action stays open for approval instead of being hidden. A command for an offline device is not a failure: Cumulocity keeps it queued until the device reconnects. Every decision, automatic, approved or dismissed, is logged as an event in Cumulocity.

## Features

| Feature | Widget |
|---|---|
| **Live home banner**: live KPIs, animated island map with zones that turn red on alarms, sky that follows the time of day, and an **“Ask the Guardian”** box | `01-home-banner.js` |
| **Our IoT devices**: 9 devices in 3 areas, live status, opens each device in Device Management | `02-iot-devices.js` |
| **How it works**: signal-to-action flow with examples | `03-how-it-works.js` |
| **Alarms**: by severity and area, repeats grouped as one incident, acknowledge in one click | `04-alarms.js` |
| **Data analysis**: 24 h / 7-day trends and access (permit) activity | `05-data-analysis.js` |
| **AI Agent Control**: 24 h forecast, anomaly detection, island risk score, graduated autonomy and **device commands via Cumulocity Operations** | `06-ai-agent-control.js` |
| **Weekly AI recommendations**: incidents per area and ranked improvements | `07-weekly-ai-recommendations.js` |
| **Ask the Guardian**: bilingual (EN/AR) assistant that answers from live data (rule-based by design) | `08-ask-the-guardian.js` |
| **Team page**: who guards which area | `09-team.js` |
| **Guardian map** & **live AI insights** (Lit components) | `lit/` |

![AI Agent Control](docs/screenshots/ai-agent-control.png)

## How the AI works · آلية الذكاء الاصطناعي

All logic runs inside the dashboard (JavaScript) against the Cumulocity REST API. No external AI service, no data leaves the platform.

1. **Forecast**: least-squares linear regression on the last 12 h of each sensor; predicts when a reading will cross its limit (with R² as confidence).
2. **Anomaly detection**: z-score of the latest reading against the sensor’s own recent pattern (2 = warning, 3 = critical); plus spike and night-time checks on denied permits.
3. **Recommendations & risk score**: rules turn forecasts, anomalies and open alarms into ranked actions and a 0–100 island risk score.
4. **Act**: safe actions run automatically; the rest wait until a guardian clicks *Let the agent do it*. The agent then:
   - sends a `c8y_Command` **operation** to the device,
   - logs a `c8y_AgentAction` event, and tracks the command status (*pending → executing → executed by device*).

| Method | Why |
|---|---|
| Linear regression | Simple, fast, explainable, runs in the browser |
| Z-score | Finds unusual readings relative to each sensor’s own normal |
| Rules + graduated autonomy | Routine tasks run on their own; people decide the rest |

**Why *Ask the Guardian* is rule-based, not a language model:** it costs nothing per question, no data leaves the platform, and it always answers with the real number from the sensor, so it never makes up a value. Its only limit is that it understands the topics it was written for (water, soil, mosquitoes, traps, permits, alarms, actions).

**Safe input:** whatever a visitor types in the question box is only compared against keyword lists. It is never run as code, never sent anywhere and never shown back as HTML. Answers are fixed sentences filled with live sensor numbers and are written to the page as plain text, so typed HTML or script tags cannot change the page. This protects it against code injection and cross-site scripting (XSS).

## What is built vs planned · المنفّذ والمخطط

| Status | What |
|---|---|
| **Built and working on Cumulocity** | Live dashboards on the REST API (`/measurement`, `/event`, `/alarm`, `/inventory`). Forecasts (linear regression), anomaly detection (z-score), risk score and ranked actions. Device commands sent with `/devicecontrol/operations` and tracked until the device reports *successful* or *failed*. Automatic reservoir refill, with every decision logged as a `c8y_AgentAction` event. Email on unauthorized access through a Smart Rule. |
| **Simulated** | The nine devices are Cumulocity simulators, not field hardware. The online demo replaces the platform with a simulated API in the browser. |
| **Planned** | The real device designs below, sending notifications from the agent's escalations, and moving device IDs into one configuration. |

## Devices

| Area | Device | Data |
|---|---|---|
| Security & Access | Permit reader (authorized / unauthorized), perimeter camera, door sensor, tamper sensor | events, alarms |
| Pest Control | Smart mosquito sensor, animal control trap | measurement `Mosquito.Activity`, trap events |
| Environmental | Water level sensor, soil moisture sensor | `WaterLevel.waterLevel`, `soilMoisture.moisture` |

Devices in the bootcamp were Cumulocity **device simulators**. See [`docs/SETUP.md`](docs/SETUP.md) for the simulator settings.

### From simulators to real devices · من المحاكاة إلى أجهزة حقيقية

Each simulator stands for a real device that can be installed on site. These are **suggested** real devices for a future deployment, not hardware that is connected today. The dashboard and the agent do not change: a real device gets its own ID from Cumulocity when it registers, so only the device IDs in the configuration change.

| Simulator | Real device | Connection | Command it receives |
|---|---|---|---|
| Water level sensor | Ultrasonic level sensor + float switch + pump relay | LoRaWAN | `START_REFILL_PUMP` |
| Soil moisture sensor | Capacitive soil probe (solar) + irrigation valve controller | LoRaWAN | `START_IRRIGATION 20` |
| Smart mosquito sensor | Smart mosquito trap (UV attractant, fan, optical counter) + misting system controller | ESP32 over Wi-Fi, or a LoRa module for LoRaWAN | `ACTIVATE_MISTING NE` |
| Animal control trap | Smart rodent trap (motion, weight and entrance sensors) | ESP32 over Wi-Fi, or a LoRa module for LoRaWAN | `TRAP_SERVICE_MODE ON` |
| Permit reader | RFID / QR access reader | Ethernet or Wi-Fi (MQTT) | none |
| Perimeter camera | IP camera with a virtual line per restricted zone | Ethernet (PoE), alerts over MQTT | none |
| Door sensor | Magnetic door contact | LoRaWAN gateway | none |
| Tamper sensor | Cover switch + accelerometer | LoRaWAN gateway | none |

### How each device works · كيف يشتغل كل جهاز

**Security & access**
- **Access reader:** reads an RFID / NFC card or QR code and checks the permit (valid, right zone, right time). Every scan is an event; a denied scan is also an alarm.
- **Perimeter camera:** a virtual line around each restricted zone. Motion is analysed on the camera, and only a line crossing is sent as an intrusion alarm, not the video.
- **Door sensor:** a magnetic contact. If the door opens with no valid permit just before, it is a **forced open** critical alarm.
- **Tamper sensor:** protects the other devices with a cover switch (box opened) and an accelerometer (hit, moved or tilted). It stays silent while all is normal and sends a tamper alarm only when someone tampers with the device.

![Security and access devices](docs/screenshots/security-devices.png)

**Pest control**

Both traps are designed to blend into a resort, so guests do not notice them.
- **Mosquito trap:** UV light or an attractant draws mosquitoes in, a fan pulls them inside where they stay captured, and an optical / IR sensor counts them.
- **Rodent trap:** the door closes only when there is **movement** (PIR) **and weight** (load cell) **and the entrance is clear** (IR). If something blocks the entrance, the door stays open.
- Both use a low-power **ESP32** edge controller: over Wi-Fi it sends the data by **MQTT / HTTPS**; for LoRaWAN it adds a **LoRa module** (the ESP32 has no LoRa built in).

![Smart pest traps](docs/screenshots/pest-traps.png)

**Water & soil**
- **Water level:** an ultrasonic sensor measures the distance to the water and turns it into a percentage. On `START_REFILL_PUMP` a relay runs the pump; a float switch stops it if the tank is full, and a time limit stops it if the level does not rise within 30 minutes (leak or empty source), so the pump never runs dry.
- **Soil moisture:** a capacitive probe (does not rust) on solar power. On `START_IRRIGATION 20` the valve opens for 20 minutes, after a person approves.

![Water and soil devices](docs/screenshots/environment-devices.png)

**How they connect**

- **Outdoor sensors** run on battery or solar power and use **LoRaWAN**: long range, low power, one gateway can cover a large part of the island.
- **LoRaWAN commands:** LoRaWAN devices don't read text commands. Cumulocity's **LoRaWAN codec** translates a command such as `START_REFILL_PUMP` into the compact format the device understands.
- **Old equipment** (existing pumps, valves, panels) does not need replacing: a **gateway** reads it over **Modbus** and sends the data to Cumulocity.
- **Security:** every device connects **outbound** to Cumulocity over **MQTT with TLS (port 8883)** using its own certificate, so no device is exposed to the internet.

## Online demo

The bootcamp platform is closed, so the [online demo](https://bothynah-alsnany.github.io/smart-island-guardian/demo/) runs the same widgets against a small simulated Cumulocity API inside the browser (`docs/demo/js/mock-c8y.js`). It has the app's pages: **Home** (banner, IoT devices, how it works), **Alarms**, **Data Analysis**, **AI Hub** (live insights and weekly recommendations), **AI Agent Control** and **Staff**. Sensor data in the demo is simulated; the widget code is the real code.

## Installation

1. In **Cockpit**, add an **HTML widget** → enable **Advanced developer mode** → **Web Component** tab → paste a file from `widgets/`.
2. Replace the placeholders (`WATER_LEVEL_DEVICE_ID`, `YOUR_GROUP_ID`, …) with your own IDs. See [`docs/SETUP.md`](docs/SETUP.md).
3. On each simulator that should receive agent commands, add the supported operation **`c8y_Command`**.

## Problems I solved

- **Too many alarms**: the simulators were too fast and alarm counts exploded. I tuned the timing and grouped repeated alarms into one incident.
- **“No data” on the water sensor**: two similar series existed; the widget now pins the right one.
- **Commands rejected**: devices refused commands until `c8y_Command` was added to their supported operations.
- **Mismatched limits**: the banner and the agent used different mosquito limits; both now use the same value.
- **Stretched charts**: a ResizeObserver redraws the charts whenever a widget changes size.

## Business model · نموذج العمل

**Who it is for:** facilities management (FM) teams at island and coastal resorts, large tourism destinations, golf courses and parks, municipalities and large campuses: any site that runs access control, pest control and landscape and irrigation as separate services.

**Value for the customer**

| Today | With Smart Island Guardian |
|---|---|
| Manual rounds find problems late | The agent predicts them and acts early |
| Spraying and irrigation on a fixed schedule | Only where and when the data says, so less water and chemicals |
| Three teams, three systems | One dashboard for security, pests and environment |
| Decisions are not recorded | Every action is logged for review and audit |

**How it earns**

1. **Setup (one time):** site survey, connecting the site's devices (new sensors, or old ones through a gateway), dashboard setup.
2. **Subscription (monthly, per device):** three plans
   - *Monitor*: live dashboards and alarms
   - *Predict*: plus forecasts, anomaly detection and the risk score
   - *Autonomous*: plus device commands, graduated autonomy and weekly recommendations
3. **Support and maintenance:** optional yearly service agreement.

**How the customer measures the return:** water used, spray volume, technician site visits, time to respond to an alarm, and incidents near guest areas, before and after.

**Why it scales:** the widgets and the agent are the same for every site. A new site only needs its own devices and limits.

## Tech

Cumulocity IoT (Cockpit, Device Management, simulators, Operations, Smart Rules) · Vanilla JavaScript Web Components · Lit · REST API · SVG charts

## Roadmap

- Connect real sensors, pumps and misting systems (the dashboard and agent stay the same; only the device changes)
- Teach *Ask the Guardian* more topics and phrasings in Arabic and English
- Stronger forecasting models once more real data is collected
- Move device IDs from code into a configuration file

## Author

**Bothynah Salem Alsnany**: designed and built the platform, dashboards, custom widgets and AI agent layer.

*Screenshots in this repository and the online demo use sample data.*

## License

© 2026 Bothynah Salem Alsnany. All rights reserved. This project is shared for viewing and evaluation only. See [LICENSE](LICENSE).
