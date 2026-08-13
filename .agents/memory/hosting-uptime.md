---
name: Hosting uptime
description: The Discord gateway needs an always-on host; HTTP self-pings and external monitors cannot guarantee free-tier uptime.
---

The bot should be hosted on an always-on/Reserved VM service for reliable 24/7 Discord connectivity. The local keep-alive and an external health monitor are useful for waking or checking a web service, but cannot override a provider's free-tier sleep policy.

**Why:** Replit documentation distinguishes always-on Reserved VM hosting from services that scale to zero or sleep when idle.

**How to apply:** Keep `/api/healthz` public and monitorable, but recommend an always-on plan when the user requires continuous Discord availability.