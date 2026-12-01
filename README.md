# Smart Island Guardian

**An IoT platform with an AI agent that predicts problems on a tourist island and acts on the devices before they happen.**

Built end to end on **Cumulocity IoT** during the Agentic AI & IoT Bootcamp by Cumulocity, Red Sea Global and NITA.

**[Open the live demo](https://noorsl.github.io/smart-island-guardian/demo/)** (a one-minute guided tour starts by itself)

![The AI agent at work: forecasts, anomaly detection, an automatic refill and an approved device command](docs/demo/agent-tour.gif)

---

## The problem

An island resort has three daily risks: mosquitoes and rodents near guest areas, water and soil running low, and people entering places they should not. Staff find these on manual rounds, often too late.

## What the agent does

Every minute, the agent runs one loop over live data from nine devices:

| Step | What happens | How |
| --- | --- | --- |
| **Sense** | Reads the latest measurements, alarms and events | Cumulocity REST API |
| **Predict** | Forecasts each sensor 24 hours ahead and finds when it will cross its limit | Least-squares linear regression on the last 12 readings, with R² confidence |
| **Detect** | Flags unusual readings and suspicious access | z-score against each sensor's own history; spikes in denied permits; scans at night |
| **Score** | Gives the island one risk score from 0 to 100 | Weighted alarms, forecasts and anomalies |
| **Recommend** | Turns findings into actions: refill, irrigate, spray, send a technician, escalate an alarm | Rules on top of the forecasts |
| **Act** | Sends the command to the device and tracks it until the device confirms | Cumulocity Operations (`c8y_Command`): pending, executing, successful |

### Graduated autonomy

The agent does not act alone on everything.

- **Safe, routine tasks run automatically.** When the reservoir is forecast to drop below 30%, the agent starts the refill pump by itself.
- **Everything else waits for a person.** Spraying, irrigation, trap service and alarm escalation need one click of approval.
- **Every decision is logged**, approved or dismissed, as an event in Cumulocity.

## Architecture

```mermaid
flowchart LR
  A["9 IoT devices<br/>water, soil, mosquito, trap,<br/>permit readers, camera, door, tamper"] -->|measurements, events, alarms| B["Cumulocity IoT<br/>devices, data, Smart Rules,<br/>REST API, Operations"]
  B -->|live data| C["AI agent<br/>forecast, anomalies,<br/>risk score, actions"]
  C --> D["Dashboard<br/>7 pages, custom widgets"]
  D -->|approve| C
  C -->|device command| B
  B -->|c8y_Command| A
```

## What I built

- **9 simulated devices** across three areas: Security and Access, Pest Control, Environment
- **7 dashboard pages**: Home, Alarms, Data Analysis, Guardian Map, Staff, Agentic AI Hub, AI Agent Control
- **9+ custom widgets** written as Web Components, all reading live data from the platform and refreshing on their own
- **Ask the Guardian**: a bilingual (Arabic and English) assistant that answers questions from live data
- **Smart Rules** that email the security team on unauthorized access
- **Device control** end to end: commands sent by the agent and confirmed by the device

## Technology

Cumulocity IoT (devices, measurements, events, alarms, Operations, Smart Rules, REST API), JavaScript Web Components, Lit, SVG charts, HTML and CSS.

## Problems I solved

- **Too many alarms:** the simulators were too fast, so alarm counts exploded. I tuned the timing and grouped repeated alarms into one incident.
- **"No data" on the water sensor:** two similar series existed. The widget now pins the right one.
- **Commands not supported:** devices rejected commands until I added `c8y_Command` to their supported operations.
- **Mismatched limits:** the banner and the agent used different mosquito limits. Both now use the same value.

## Next steps

- Connect real sensors, pumps and misting systems (the dashboard and agent stay the same; only the device changes)
- Connect Ask the Guardian to a language model
- Stronger forecasting as more real data comes in
- Move device settings into one configuration file, so a new site is just a new device group

## About the demo

The [online demo](https://noorsl.github.io/smart-island-guardian/demo/) runs the same widgets that run on Cumulocity. Because the bootcamp platform is closed, they are connected to a small simulated Cumulocity API that runs in the browser, with simulated sensor data.

## License

© 2026 Bothynah Salem Alsnany. All rights reserved. This project is shared for viewing and evaluation only. See [LICENSE](LICENSE).

## Contact

Bothynah Alsnany · [GitHub](https://github.com/noorsl) · reach me on LinkedIn
