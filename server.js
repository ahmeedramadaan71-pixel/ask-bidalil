// اسأل بدليل — سيرفر Node بدون أي مكتبات خارجية.
// التشغيل محليًا: node server.js   |   على Vercel: بيتنادى من api/index.js
// متغيرات البيئة: GEMINI_API_KEY (إجباري للإجابات الذكية)، ADMIN_PASSWORD (لوحة الإدارة)،
// GEMINI_MODEL (اختياري)، PORT (اختياري)، DATA_DIR (اختياري لتخزين الأسئلة).

const http = require('node:http');
const fs = require('node:fs');
const zlib = require('node:zlib');
const path = require('node:path');
const INDEX_HTML = Buffer.from(
    "PCFkb2N0eXBlIGh0bWw+CjxodG1sIGxhbmc9ImFyIiBkaXI9InJ0bCI+CjxoZWFkPgo8bWV0YSBjaGFyc2V0PSJ1dGYtOCIgLz4KPG1ldGEgbmFtZT0idmlld3BvcnQiIGNvbnRlbnQ9IndpZHRoPWRldmljZS13aWR0aCwgaW5pdGlhbC1zY2FsZT0xIiAvPgo8dGl0bGU+2KfYs9ij2YQg2KjYr9mE2YrZhCDigJQg2KXYrNin2KjYp9iqINmF2YYg2KfZhNmC2LHYotmGINmI2KfZhNiz2YbYqTwvdGl0bGU+CjxtZXRhIG5hbWU9ImRlc2NyaXB0aW9uIiBjb250ZW50PSLYp9iz2KPZhCDZgdmKINij2Yog2K3Yp9is2Kkg2KrYrti1INin2YTYpdiz2YTYp9mF2Iwg2YjYp9mE2YXZiNmC2Lkg2YrYrNin2YjYqNmDINio2KPYr9mE2Kkg2YXZhiDYp9mE2YLYsdii2YYg2YjYp9mE2LPZhtipINmF2Lkg2KfZhNiq2YHYs9mK2LEg2YjYo9ix2YLYp9mFINin2YTYo9it2KfYr9mK2KsuIiAvPgo8c3R5bGU+CiAgOnJvb3R7CiAgICAtLWluazojMjUxZjIxOyAtLWluazI6IzU4NTI1NDsgLS1oYWlyOiNlYWU5ZWE7IC0tc2FuZDojZjRlZmVjOyAtLXBhZ2U6I2ZmZjsKICAgIC0tdGVhbDojM2Y3ZDZjOyAtLXJlZDojYzQzMDJiOyAtLXJhZGl1czoxNHB4OwogIH0KICAqe2JveC1zaXppbmc6Ym9yZGVyLWJveH0KICBib2R5e21hcmdpbjowO2JhY2tncm91bmQ6dmFyKC0tc2FuZCk7Y29sb3I6dmFyKC0taW5rKTtmb250LWZhbWlseToiTm90byBOYXNraCBBcmFiaWMiLCJBbWlyaSIsIlNlZ29lIFVJIixUYWhvbWEsc3lzdGVtLXVpLHNhbnMtc2VyaWY7bGluZS1oZWlnaHQ6MS45fQogIGF7Y29sb3I6dmFyKC0tdGVhbCl9CiAgaGVhZGVyLnNpdGV7YmFja2dyb3VuZDp2YXIoLS1wYWdlKTtib3JkZXItYm90dG9tOjFweCBzb2xpZCB2YXIoLS1oYWlyKTtwYWRkaW5nOjE4cHggMTZweCAwfQogIC53cmFwe21heC13aWR0aDo4MjBweDttYXJnaW46MCBhdXRvfQogIGgxe21hcmdpbjowO2ZvbnQtc2l6ZToyNnB4O2xldHRlci1zcGFjaW5nOi0uMDFlbX0KICAudGFne2NvbG9yOnZhcigtLWluazIpO2ZvbnQtc2l6ZToxM3B4O21hcmdpbi10b3A6MnB4fQogIG5hdi50YWJze2Rpc3BsYXk6ZmxleDtnYXA6MThweDttYXJnaW4tdG9wOjE0cHg7ZmxleC13cmFwOndyYXB9CiAgbmF2LnRhYnMgYnV0dG9ue2JhY2tncm91bmQ6bm9uZTtib3JkZXI6MDtwYWRkaW5nOjEwcHggMDtmb250OmluaGVyaXQ7Y29sb3I6dmFyKC0taW5rMik7Y3Vyc29yOnBvaW50ZXI7Ym9yZGVyLWJvdHRvbToycHggc29saWQgdHJhbnNwYXJlbnR9CiAgbmF2LnRhYnMgYnV0dG9uW2FyaWEtc2VsZWN0ZWQ9InRydWUiXXtjb2xvcjp2YXIoLS1pbmspO2JvcmRlci1ib3R0b20tY29sb3I6dmFyKC0taW5rKX0KICBtYWlue3BhZGRpbmc6MThweCAxNnB4IDQwcHh9CiAgLmNhcmR7YmFja2dyb3VuZDp2YXIoLS1wYWdlKTtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWhhaXIpO2JvcmRlci1yYWRpdXM6dmFyKC0tcmFkaXVzKTtwYWRkaW5nOjE4cHg7bWFyZ2luOjAgMCAxNnB4fQogIC5zZWFyY2h7ZGlzcGxheTpncmlkO2dhcDoxMHB4fQogIC5zZWFyY2ggaW5wdXR7d2lkdGg6MTAwJTttaW4td2lkdGg6MDtmb250OmluaGVyaXQ7cGFkZGluZzoxMnB4IDE0cHg7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1oYWlyKTtib3JkZXItcmFkaXVzOjEwcHg7YmFja2dyb3VuZDojZmZmO2NvbG9yOnZhcigtLWluayl9CiAgQG1lZGlhIChtaW4td2lkdGg6NTYwcHgpey5zZWFyY2h7Z3JpZC10ZW1wbGF0ZS1jb2x1bW5zOjFmciBhdXRvO2FsaWduLWl0ZW1zOmNlbnRlcn19CiAgLnNlYXJjaCBpbnB1dDpmb2N1c3tvdXRsaW5lOjJweCBzb2xpZCB2YXIoLS10ZWFsKTtvdXRsaW5lLW9mZnNldDoxcHh9CiAgYnV0dG9uLnByaW1hcnl7Zm9udDppbmhlcml0O2JhY2tncm91bmQ6dmFyKC0taW5rKTtjb2xvcjojZmZmO2JvcmRlcjowO2JvcmRlci1yYWRpdXM6MTBweDtwYWRkaW5nOjEycHggMjJweDtjdXJzb3I6cG9pbnRlcn0KICBidXR0b24ucHJpbWFyeTpkaXNhYmxlZHtvcGFjaXR5Oi41NTtjdXJzb3I6ZGVmYXVsdH0KICBidXR0b24uZ2hvc3R7Zm9udDppbmhlcml0O2JhY2tncm91bmQ6I2ZmZjtjb2xvcjp2YXIoLS1pbmspO2JvcmRlcjoxcHggc29saWQgdmFyKC0taGFpcik7Ym9yZGVyLXJhZGl1czoxMHB4O3BhZGRpbmc6OHB4IDE0cHg7Y3Vyc29yOnBvaW50ZXJ9CiAgLmNoaXBze2Rpc3BsYXk6ZmxleDtnYXA6OHB4O2ZsZXgtd3JhcDp3cmFwO21hcmdpbi10b3A6MTJweH0KICAuY2hpcHMgYnV0dG9ue2ZvbnQ6aW5oZXJpdDtmb250LXNpemU6MTRweDtiYWNrZ3JvdW5kOiNmZmY7Ym9yZGVyOjFweCBzb2xpZCB2YXIoLS1oYWlyKTtib3JkZXItcmFkaXVzOjk5OXB4O3BhZGRpbmc6NnB4IDE0cHg7Y3Vyc29yOnBvaW50ZXI7Y29sb3I6dmFyKC0taW5rMil9CiAgaDJ7Zm9udC1zaXplOjE5cHg7bWFyZ2luOjAgMCA4cHh9CiAgLmxhYmVse2ZvbnQtc2l6ZToxM3B4O2NvbG9yOnZhcigtLWluazIpO21hcmdpbjowIDAgNHB4fQogIC5hbnN3ZXJ7Zm9udC1zaXplOjE3cHg7bGluZS1oZWlnaHQ6Mn0KICAubm90aWNle2JhY2tncm91bmQ6dmFyKC0tc2FuZCk7Ym9yZGVyLXJhZGl1czoxMHB4O3BhZGRpbmc6MTJweCAxNHB4O2ZvbnQtc2l6ZToxNHB4O2NvbG9yOnZhcigtLWluazIpO21hcmdpbjoxMnB4IDAgMH0KICAubm90aWNlLndhcm57YmFja2dyb3VuZDojZmRmM2U3O2NvbG9yOiM3YTRiMTJ9CiAgLmV2e2JvcmRlcjoxcHggc29saWQgdmFyKC0taGFpcik7Ym9yZGVyLXJhZGl1czoxMnB4O3BhZGRpbmc6MTRweCAxNnB4O21hcmdpbjoxMnB4IDB9CiAgLmV2LWhlYWR7ZGlzcGxheTpmbGV4O2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2dhcDoxMnB4O2FsaWduLWl0ZW1zOmJhc2VsaW5lO2ZsZXgtd3JhcDp3cmFwO2ZvbnQtc2l6ZToxM3B4O2NvbG9yOnZhcigtLWluazIpfQogIC5ldi1oZWFkIGJ7Y29sb3I6dmFyKC0taW5rKX0KICAuYXlhaHtmb250LXNpemU6MjFweDtsaW5lLWhlaWdodDoyLjE7bWFyZ2luOjZweCAwIDA7Zm9udC1mYW1pbHk6Ik5vdG8gTmFza2ggQXJhYmljIiwiQW1pcmkiLHNlcmlmfQogIC5oYWRpdGh7Zm9udC1zaXplOjE2cHg7bGluZS1oZWlnaHQ6MjttYXJnaW46NnB4IDAgMH0KICAudGFmc2lye2ZvbnQtc2l6ZToxNHB4O2NvbG9yOnZhcigtLWluazIpO21hcmdpbjoxMHB4IDAgMDtsaW5lLWhlaWdodDoxLjl9CiAgLnJlZntkaXNwbGF5OmlubGluZS1ibG9jaztmb250LXNpemU6MTJweDtiYWNrZ3JvdW5kOiNlZWY0ZjI7Y29sb3I6dmFyKC0tdGVhbCk7Ym9yZGVyLXJhZGl1czo2cHg7cGFkZGluZzoxcHggNnB4O21hcmdpbjowIDJweDtmb250LWZhbWlseTpzeXN0ZW0tdWksc2Fucy1zZXJpZn0KICAubXV0ZWR7Y29sb3I6dmFyKC0taW5rMik7Zm9udC1zaXplOjE0cHh9CiAgLmVycntjb2xvcjp2YXIoLS1yZWQpO2ZvbnQtc2l6ZToxNHB4fQogIC5oaWRkZW57ZGlzcGxheTpub25lfQogIHRleHRhcmVhLGlucHV0LnR4dHt3aWR0aDoxMDAlO2ZvbnQ6aW5oZXJpdDtwYWRkaW5nOjEwcHggMTJweDtib3JkZXI6MXB4IHNvbGlkIHZhcigtLWhhaXIpO2JvcmRlci1yYWRpdXM6MTBweDtiYWNrZ3JvdW5kOiNmZmY7Y29sb3I6dmFyKC0taW5rKX0KICB0ZXh0YXJlYXttaW4taGVpZ2h0OjkwcHg7cmVzaXplOnZlcnRpY2FsfQogIC5ncmlke2Rpc3BsYXk6Z3JpZDtnYXA6MTJweH0KICAucm93e2Rpc3BsYXk6ZmxleDtnYXA6MTBweDtmbGV4LXdyYXA6d3JhcDthbGlnbi1pdGVtczpjZW50ZXJ9CiAgLnFpdGVte2JvcmRlci1ib3R0b206MXB4IHNvbGlkIHZhcigtLWhhaXIpO3BhZGRpbmc6MTBweCAwO2ZvbnQtc2l6ZToxNXB4fQogIC5xaXRlbSBzbWFsbHtkaXNwbGF5OmJsb2NrO2NvbG9yOnZhcigtLWluazIpO2ZvbnQtc2l6ZToxMnB4fQogIGZvb3Rlci5zaXRle2NvbG9yOnZhcigtLWluazIpO2ZvbnQtc2l6ZToxM3B4O3BhZGRpbmc6MCAxNnB4IDMwcHh9CiAgLnNwaW5uZXJ7ZGlzcGxheTppbmxpbmUtYmxvY2s7d2lkdGg6MTRweDtoZWlnaHQ6MTRweDtib3JkZXI6MnB4IHNvbGlkICNmZmY7Ym9yZGVyLXJpZ2h0LWNvbG9yOnRyYW5zcGFyZW50O2JvcmRlci1yYWRpdXM6NTAlO2FuaW1hdGlvbjpzcGluIC43cyBsaW5lYXIgaW5maW5pdGU7dmVydGljYWwtYWxpZ246LTJweDttYXJnaW4taW5saW5lLXN0YXJ0OjZweH0KICBAa2V5ZnJhbWVzIHNwaW57dG97dHJhbnNmb3JtOnJvdGF0ZSgzNjBkZWcpfX0KICBAbWVkaWEgKG1heC13aWR0aDo1MjBweCl7aDF7Zm9udC1zaXplOjIycHh9LmNhcmR7cGFkZGluZzoxNHB4fS5heWFoe2ZvbnQtc2l6ZToxOXB4fX0KPC9zdHlsZT4KPC9oZWFkPgo8Ym9keT4KPGhlYWRlciBjbGFzcz0ic2l0ZSI+CiAgPGRpdiBjbGFzcz0id3JhcCI+CiAgICA8aDE+2KfYs9ij2YQg2KjYr9mE2YrZhDwvaDE+CiAgICA8ZGl2IGNsYXNzPSJ0YWciPtil2KzYp9io2KfYqiDZhdmGINin2YTZgtix2KLZhiDZiNin2YTYs9mG2KnYjCDYqNij2K/ZhNipINmI2KPYsdmC2KfZhSDZhdix2KfYrNi5PC9kaXY+CiAgICA8bmF2IGNsYXNzPSJ0YWJzIiByb2xlPSJ0YWJsaXN0Ij4KICAgICAgPGJ1dHRvbiByb2xlPSJ0YWIiIGRhdGEtdGFiPSJhc2siIGFyaWEtc2VsZWN0ZWQ9InRydWUiPtin2LPYo9mEPC9idXR0b24+CiAgICAgIDxidXR0b24gcm9sZT0idGFiIiBkYXRhLXRhYj0icXVyYW4iIGFyaWEtc2VsZWN0ZWQ9ImZhbHNlIj7Yp9mE2YLYsdii2YY8L2J1dHRvbj4KICAgICAgPGJ1dHRvbiByb2xlPSJ0YWIiIGRhdGEtdGFiPSJoYWRpdGgiIGFyaWEtc2VsZWN0ZWQ9ImZhbHNlIj7Yp9mE2K3Yr9mK2Ks8L2J1dHRvbj4KICAgICAgPGJ1dHRvbiByb2xlPSJ0YWIiIGRhdGEtdGFiPSJhZG1pbiIgYXJpYS1zZWxlY3RlZD0iZmFsc2UiPtin2YTYpdiv2KfYsdipPC9idXR0b24+CiAgICA8L25hdj4KICA8L2Rpdj4KPC9oZWFkZXI+Cgo8bWFpbiBjbGFzcz0id3JhcCI+CiAgPCEtLSDYp9iz2KPZhCAtLT4KICA8c2VjdGlvbiBpZD0idGFiLWFzayI+CiAgICA8ZGl2IGNsYXNzPSJjYXJkIj4KICAgICAgPGZvcm0gY2xhc3M9InNlYXJjaCIgaWQ9ImFza0Zvcm0iPgogICAgICAgIDxpbnB1dCBpZD0icSIgdHlwZT0ic2VhcmNoIiBwbGFjZWhvbGRlcj0i2KfZg9iq2Kgg2LPYpNin2YTZg+KApiDZhdir2KfZhDog2K3Zg9mFINiq2LHYqNmK2Kkg2KfZhNmC2LfYtyIgYXV0b2NvbXBsZXRlPSJvZmYiIC8+CiAgICAgICAgPGJ1dHRvbiBjbGFzcz0icHJpbWFyeSIgaWQ9ImFza0J0biIgdHlwZT0ic3VibWl0Ij7Yp9iz2KPZhDwvYnV0dG9uPgogICAgICA8L2Zvcm0+CiAgICAgIDxkaXYgY2xhc3M9ImNoaXBzIiBpZD0iY2hpcHMiPgogICAgICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIj7YrdmD2YUg2KfZhNix2KjYpzwvYnV0dG9uPgogICAgICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIj7YqNixINin2YTZiNin2YTYr9mK2YY8L2J1dHRvbj4KICAgICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiI+2K3Zg9mFINiq2LHYqNmK2Kkg2KfZhNmC2LfYtzwvYnV0dG9uPgogICAgICAgIDxidXR0b24gdHlwZT0iYnV0dG9uIj7Yp9mE2KrZiNio2Kk8L2J1dHRvbj4KICAgICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiI+2KfZhNi62YrYqNipPC9idXR0b24+CiAgICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iPti12YrYp9mFINix2YXYttin2YY8L2J1dHRvbj4KICAgICAgICA8YnV0dG9uIHR5cGU9ImJ1dHRvbiI+2KfZhNit2KzYp9ioPC9idXR0b24+CiAgICAgICAgPGJ1dHRvbiB0eXBlPSJidXR0b24iPtin2YTYtdio2LE8L2J1dHRvbj4KICAgICAgPC9kaXY+CiAgICA8L2Rpdj4KICAgIDxkaXYgaWQ9ImFuc3dlciI+PC9kaXY+CiAgPC9zZWN0aW9uPgoKICA8IS0tINin2YTZgtix2KLZhiAtLT4KICA8c2VjdGlvbiBpZD0idGFiLXF1cmFuIiBjbGFzcz0iaGlkZGVuIj4KICAgIDxkaXYgY2xhc3M9ImNhcmQiPgogICAgICA8Zm9ybSBjbGFzcz0ic2VhcmNoIiBpZD0icXVyYW5Gb3JtIj4KICAgICAgICA8aW5wdXQgaWQ9InFxIiB0eXBlPSJzZWFyY2giIHBsYWNlaG9sZGVyPSLZg9mE2YXYqSDYo9mIINis2YXZhNipINmB2Yog2KfZhNmC2LHYotmGIiBhdXRvY29tcGxldGU9Im9mZiIgLz4KICAgICAgICA8YnV0dG9uIGNsYXNzPSJwcmltYXJ5IiB0eXBlPSJzdWJtaXQiPtin2KjYrdirPC9idXR0b24+CiAgICAgIDwvZm9ybT4KICAgICAgPHAgY2xhc3M9Im11dGVkIiBzdHlsZT0ibWFyZ2luOjEycHggMCAwIj7Yp9mE2KjYrdirINmB2Yog2abZotmj2aYg2KLZitipINio2KfZhNmG2LUg2KfZhNi52KvZhdin2YbZitiMINio2YrYqtis2KfZh9mEINin2YTYqti02YPZitmEINmI2LHYs9mFINin2YTZh9mF2LLYp9iqLjwvcD4KICAgIDwvZGl2PgogICAgPGRpdiBpZD0icXVyYW5PdXQiPjwvZGl2PgogIDwvc2VjdGlvbj4KCiAgPCEtLSDYp9mE2K3Yr9mK2KsgLS0+CiAgPHNlY3Rpb24gaWQ9InRhYi1oYWRpdGgiIGNsYXNzPSJoaWRkZW4iPgogICAgPGRpdiBjbGFzcz0iY2FyZCI+CiAgICAgIDxmb3JtIGNsYXNzPSJzZWFyY2giIGlkPSJoYWRpdGhGb3JtIj4KICAgICAgICA8aW5wdXQgaWQ9ImhxIiB0eXBlPSJzZWFyY2giIHBsYWNlaG9sZGVyPSLZg9mE2YXYqSDZgdmKINin2YTYrdiv2YrYq9iMINmF2KvYp9mEOiDYp9mE2YfYsdipIiBhdXRvY29tcGxldGU9Im9mZiIgLz4KICAgICAgICA8YnV0dG9uIGNsYXNzPSJwcmltYXJ5IiB0eXBlPSJzdWJtaXQiPtin2KjYrdirPC9idXR0b24+CiAgICAgIDwvZm9ybT4KICAgICAgPHAgY2xhc3M9Im11dGVkIiBzdHlsZT0ibWFyZ2luOjEycHggMCAwIj7Yp9mE2KjYrdirINmB2Yog2KfZhNio2K7Yp9ix2Yog2YjZhdiz2YTZhSDZiNiz2YbZhiDYo9io2Yog2K/Yp9mI2K8g2YjYp9mE2KrYsdmF2LDZiiDZiNin2YTZhtiz2KfYptmKINmI2KfYqNmGINmF2KfYrNmH2Iwg2KjYp9mE2K/Ysdis2Kkg2YjYsdmC2YUg2KfZhNit2K/ZitirLjwvcD4KICAgIDwvZGl2PgogICAgPGRpdiBpZD0iaGFkaXRoT3V0Ij48L2Rpdj4KICA8L3NlY3Rpb24+CgogIDwhLS0g2KfZhNil2K/Yp9ix2KkgLS0+CiAgPHNlY3Rpb24gaWQ9InRhYi1hZG1pbiIgY2xhc3M9ImhpZGRlbiI+CiAgICA8ZGl2IGlkPSJhZG1pbkxvZ2luIiBjbGFzcz0iY2FyZCI+CiAgICAgIDxoMj7ZhNmI2K3YqSDYp9mE2KXYr9in2LHYqTwvaDI+CiAgICAgIDxwIGNsYXNzPSJtdXRlZCI+2K/ZiiDYtdmB2K3YqtmDINin2YbYqi4g2KfYr9iu2YQg2KjZg9mE2YXYqSDYp9mE2LPYsSDYp9mE2YTZiiDYuNio2LfYqtmH2Kcg2YHZiiDYpdi52K/Yp9iv2KfYqiDYp9mE2KfYs9iq2LbYp9mB2KkgKEFETUlOX1BBU1NXT1JEKS48L3A+CiAgICAgIDxkaXYgY2xhc3M9ImdyaWQiPgogICAgICAgIDxpbnB1dCBpZD0icHciIGNsYXNzPSJ0eHQiIHR5cGU9InBhc3N3b3JkIiBwbGFjZWhvbGRlcj0i2YPZhNmF2Kkg2KfZhNiz2LEiIC8+CiAgICAgICAgPGRpdiBjbGFzcz0icm93Ij48YnV0dG9uIGNsYXNzPSJwcmltYXJ5IiBpZD0ibG9naW5CdG4iIHR5cGU9ImJ1dHRvbiI+2K/YrtmI2YQ8L2J1dHRvbj48c3BhbiBpZD0ibG9naW5Nc2ciIGNsYXNzPSJlcnIiPjwvc3Bhbj48L2Rpdj4KICAgICAgPC9kaXY+CiAgICA8L2Rpdj4KCiAgICA8ZGl2IGlkPSJhZG1pblBhbmVsIiBjbGFzcz0iaGlkZGVuIj4KICAgICAgPGRpdiBjbGFzcz0iY2FyZCI+CiAgICAgICAgPGgyPtin2YTYo9iz2KbZhNipINin2YTZhNmKINmF2K3Yqtin2KzYqSDYpdis2KfYqNipPC9oMj4KICAgICAgICA8cCBjbGFzcz0ibXV0ZWQiIGlkPSJxQ291bnQiPjwvcD4KICAgICAgICA8ZGl2IGlkPSJxTGlzdCI+PC9kaXY+CiAgICAgICAgPGRpdiBjbGFzcz0icm93IiBzdHlsZT0ibWFyZ2luLXRvcDoxMnB4Ij48YnV0dG9uIGNsYXNzPSJnaG9zdCIgaWQ9InJlZnJlc2hRIiB0eXBlPSJidXR0b24iPtiq2K3Yr9mK2Ks8L2J1dHRvbj48L2Rpdj4KICAgICAgPC9kaXY+CiAgICAgIDxkaXYgY2xhc3M9ImNhcmQiPgogICAgICAgIDxoMj7Yo9i22YEg2KXYrNin2KjYqTwvaDI+CiAgICAgICAgPGRpdiBjbGFzcz0iZ3JpZCI+CiAgICAgICAgICA8ZGl2PjxwIGNsYXNzPSJsYWJlbCI+2KfZhNiz2KTYp9mEPC9wPjxpbnB1dCBpZD0iYVEiIGNsYXNzPSJ0eHQiIHR5cGU9InRleHQiIC8+PC9kaXY+CiAgICAgICAgICA8ZGl2PjxwIGNsYXNzPSJsYWJlbCI+2KfZhNis2YjYp9ioPC9wPjx0ZXh0YXJlYSBpZD0iYUEiPjwvdGV4dGFyZWE+PC9kaXY+CiAgICAgICAgICA8ZGl2PjxwIGNsYXNzPSJsYWJlbCI+2KfZhNii2YrYp9iqICjZhdir2KfZhDogMjoyNzUsIDE3OjIzKTwvcD48aW5wdXQgaWQ9ImFZIiBjbGFzcz0idHh0IiB0eXBlPSJ0ZXh0IiBwbGFjZWhvbGRlcj0iMjoyNzUsIDE3OjIzIiBkaXI9Imx0ciIgLz48L2Rpdj4KICAgICAgICAgIDxkaXY+PHAgY2xhc3M9ImxhYmVsIj7Yp9mE2KPYrdin2K/ZitirICjZhdir2KfZhDogYnVraGFyaTozNDgyLCBtdXNsaW06MjI0Mik8L3A+PGlucHV0IGlkPSJhSCIgY2xhc3M9InR4dCIgdHlwZT0idGV4dCIgcGxhY2Vob2xkZXI9ImJ1a2hhcmk6MzQ4MiIgZGlyPSJsdHIiIC8+PC9kaXY+CiAgICAgICAgICA8ZGl2PjxwIGNsYXNzPSJsYWJlbCI+2YXZhNin2K3YuNipINin2YTYrtmE2KfZgSAo2KfYrtiq2YrYp9ix2YopPC9wPjx0ZXh0YXJlYSBpZD0iYU4iPjwvdGV4dGFyZWE+PC9kaXY+CiAgICAgICAgICA8ZGl2IGNsYXNzPSJyb3ciPjxidXR0b24gY2xhc3M9InByaW1hcnkiIGlkPSJwdWJCdG4iIHR5cGU9ImJ1dHRvbiI+2KfZhti02LEg2KfZhNil2KzYp9io2Kk8L2J1dHRvbj48c3BhbiBpZD0icHViTXNnIiBjbGFzcz0ibXV0ZWQiPjwvc3Bhbj48L2Rpdj4KICAgICAgICA8L2Rpdj4KICAgICAgPC9kaXY+CiAgICA8L2Rpdj4KICA8L3NlY3Rpb24+CjwvbWFpbj4KCjxmb290ZXIgY2xhc3M9InNpdGUgd3JhcCI+CiAg2KfZhNij2K/ZhNipINmF2YYg2KfZhNmG2LUg2KfZhNi52KvZhdin2YbZiiDZhNmE2YLYsdii2YbYjCDZiNin2YTYqtmB2LPZitixINin2YTZhdmK2LPZkdix2Iwg2YjZg9iq2Kgg2KfZhNiz2YbYqSDYp9mE2YXYudiq2YXYr9ipINio2KPYsdmC2KfZhSDYp9mE2KPYrdin2K/ZitirINmI2K/Ysdis2KfYqtmH2Kcg2LnZhNmJIHN1bm5haC5jb20uCiAg2KfZhNmF2YjZgti5INmF2LQg2KjYr9mK2YQg2LnZhiDYr9in2LEg2KfZhNil2YHYqtin2KEg2YjZhNinINi52YYg2LnYp9mE2YXYjCDZiNmD2YQg2YHYqtmI2Ykg2LTYrti12YrYqSDZhdit2KrYp9is2Kkg2LPYpNin2YQg2KPZh9mEINin2YTYudmE2YUuCjwvZm9vdGVyPgoKPHNjcmlwdD4KY29uc3QgJCA9IChzKSA9PiBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKHMpOwpjb25zdCBlbCA9ICh0YWcsIGNscywgdGV4dCkgPT4geyBjb25zdCBlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCh0YWcpOyBpZiAoY2xzKSBlLmNsYXNzTmFtZSA9IGNsczsgaWYgKHRleHQgIT0gbnVsbCkgZS50ZXh0Q29udGVudCA9IHRleHQ7IHJldHVybiBlOyB9OwoKLy8gLS0tLS0tLS0tLSDYqtio2YjZitio2KfYqiAtLS0tLS0tLS0tCmRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJ25hdi50YWJzIGJ1dHRvbicpLmZvckVhY2goKGIpID0+IHsKICBiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gewogICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbCgnbmF2LnRhYnMgYnV0dG9uJykuZm9yRWFjaCgoeCkgPT4geC5zZXRBdHRyaWJ1dGUoJ2FyaWEtc2VsZWN0ZWQnLCBTdHJpbmcoeCA9PT0gYikpKTsKICAgIFsnYXNrJywgJ3F1cmFuJywgJ2hhZGl0aCcsICdhZG1pbiddLmZvckVhY2goKHQpID0+ICQoJyN0YWItJyArIHQpLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHQgIT09IGIuZGF0YXNldC50YWIpKTsKICAgIGlmIChiLmRhdGFzZXQudGFiID09PSAnYWRtaW4nICYmIHNlc3Npb25TdG9yYWdlLmdldEl0ZW0oJ2FkbWluJykpIGxvYWRRdWVzdGlvbnMoKTsKICB9KTsKfSk7CgovLyAtLS0tLS0tLS0tINi52LHYtiDYp9mE2KPYr9mE2KkgLS0tLS0tLS0tLQpmdW5jdGlvbiByZWZDaGlwcyh0ZXh0KSB7CiAgY29uc3QgZnJhZyA9IGRvY3VtZW50LmNyZWF0ZURvY3VtZW50RnJhZ21lbnQoKTsKICBjb25zdCBwYXJ0cyA9IFN0cmluZyh0ZXh0IHx8ICcnKS5zcGxpdCgvKFxbKD86UXxIKTpbXlxdXXsxLDQwfVxdKS9nKTsKICBmb3IgKGNvbnN0IHAgb2YgcGFydHMpIHsKICAgIGNvbnN0IG0gPSBwLm1hdGNoKC9eXFsoUXxIKTooW15cXV17MSw0MH0pXF0kLyk7CiAgICBpZiAobSkgeyBjb25zdCBzID0gZWwoJ3NwYW4nLCAncmVmJywgbVsxXSA9PT0gJ1EnID8gJ9ii2YrYqSAnICsgbVsyXSA6ICfYrdiv2YrYqyAnICsgbVsyXS5zcGxpdCgnOicpLnNsaWNlKDEpLmpvaW4oJzonKSk7IGZyYWcuYXBwZW5kQ2hpbGQocyk7IH0KICAgIGVsc2UgaWYgKHApIGZyYWcuYXBwZW5kQ2hpbGQoZG9jdW1lbnQuY3JlYXRlVGV4dE5vZGUocCkpOwogIH0KICByZXR1cm4gZnJhZzsKfQoKZnVuY3Rpb24gYXlhaENhcmQodikgewogIGNvbnN0IGQgPSBlbCgnZGl2JywgJ2V2Jyk7CiAgY29uc3QgaGVhZCA9IGVsKCdkaXYnLCAnZXYtaGVhZCcpOwogIGNvbnN0IHQgPSBlbCgnZGl2Jyk7IHQuaW5uZXJIVE1MID0gJzxiPtiz2YjYsdipICcgKyB2LnN1cmFoICsgJyDigJQg2KfZhNii2YrYqSAnICsgdi5hICsgJzwvYj4nOwogIGNvbnN0IGEgPSBlbCgnYScpOyBhLmhyZWYgPSB2LnVybDsgYS50YXJnZXQgPSAnX2JsYW5rJzsgYS5yZWwgPSAnbm9yZWZlcnJlcic7IGEudGV4dENvbnRlbnQgPSAncXVyYW4uY29tJzsKICBoZWFkLmFwcGVuZCh0LCBhKTsKICBkLmFwcGVuZENoaWxkKGhlYWQpOwogIGQuYXBwZW5kQ2hpbGQoZWwoJ3AnLCAnYXlhaCcsIHYudGV4dCkpOwogIGlmICh2LnRhZnNpcikgewogICAgY29uc3QgYnRuID0gZWwoJ2J1dHRvbicsICdnaG9zdCcsICfYp9mE2KrZgdiz2YrYsSDYp9mE2YXZitiz2ZHYsScpOyBidG4udHlwZSA9ICdidXR0b24nOyBidG4uc3R5bGUubWFyZ2luVG9wID0gJzEwcHgnOwogICAgY29uc3QgcCA9IGVsKCdwJywgJ3RhZnNpcicsIHYudGFmc2lyKTsgcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTsKICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHsgcC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nKTsgYnRuLnRleHRDb250ZW50ID0gcC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpID8gJ9in2YTYqtmB2LPZitixINin2YTZhdmK2LPZkdixJyA6ICfYpdiu2YHYp9ihINin2YTYqtmB2LPZitixJzsgfSk7CiAgICBkLmFwcGVuZChidG4sIHApOwogIH0KICByZXR1cm4gZDsKfQpmdW5jdGlvbiBoYWRpdGhDYXJkKGgpIHsKICBjb25zdCBkID0gZWwoJ2RpdicsICdldicpOwogIGNvbnN0IGhlYWQgPSBlbCgnZGl2JywgJ2V2LWhlYWQnKTsKICBjb25zdCB0ID0gZWwoJ2RpdicpOyB0LmlubmVySFRNTCA9ICc8Yj4nICsgaC5jb2xsZWN0aW9uICsgJyDigJQg2K3Yr9mK2KsgJyArIGgubiArIChoLmdyYWRlID8gJyAoJyArIGguZ3JhZGUgKyAnKScgOiAnJykgKyAnPC9iPic7CiAgY29uc3QgYSA9IGVsKCdhJyk7IGEuaHJlZiA9IGgudXJsOyBhLnRhcmdldCA9ICdfYmxhbmsnOyBhLnJlbCA9ICdub3JlZmVycmVyJzsgYS50ZXh0Q29udGVudCA9ICdzdW5uYWguY29tJzsKICBoZWFkLmFwcGVuZCh0LCBhKTsKICBkLmFwcGVuZChoZWFkLCBlbCgncCcsICdoYWRpdGgnLCBoLnRleHQpKTsKICByZXR1cm4gZDsKfQoKLy8gLS0tLS0tLS0tLSDYp9iz2KPZhCAtLS0tLS0tLS0tCmFzeW5jIGZ1bmN0aW9uIGFzayhxKSB7CiAgY29uc3Qgb3V0ID0gJCgnI2Fuc3dlcicpOwogIG91dC5pbm5lckhUTUwgPSAnJzsKICBjb25zdCBsb2FkaW5nID0gZWwoJ2RpdicsICdjYXJkIG11dGVkJywgJ9io2YrYr9mI2LEg2LnZhNmJINin2YTYo9iv2YTYqeKApicpOwogIG91dC5hcHBlbmRDaGlsZChsb2FkaW5nKTsKICB0cnkgewogICAgY29uc3QgciA9IGF3YWl0IGZldGNoKCcvYXBpL2FzaycsIHsgbWV0aG9kOiAnUE9TVCcsIGhlYWRlcnM6IHsgJ2NvbnRlbnQtdHlwZSc6ICdhcHBsaWNhdGlvbi9qc29uJyB9LCBib2R5OiBKU09OLnN0cmluZ2lmeSh7IHF1ZXN0aW9uOiBxIH0pIH0pOwogICAgY29uc3QgZCA9IGF3YWl0IHIuanNvbigpOwogICAgb3V0LmlubmVySFRNTCA9ICcnOwogICAgaWYgKCFyLm9rKSB7IG91dC5hcHBlbmRDaGlsZChlbCgnZGl2JywgJ2NhcmQgZXJyJywgZC5lcnJvciB8fCAn2K3YtdmEINiu2LfYoycpKTsgcmV0dXJuOyB9CgogICAgaWYgKGQuYW5zd2VyKSB7CiAgICAgIGNvbnN0IGMgPSBlbCgnZGl2JywgJ2NhcmQnKTsKICAgICAgYy5hcHBlbmRDaGlsZChlbCgncCcsICdsYWJlbCcsICfYp9mE2KzZiNin2KgnKSk7CiAgICAgIGNvbnN0IHAgPSBlbCgncCcsICdhbnN3ZXInKTsgcC5hcHBlbmRDaGlsZChyZWZDaGlwcyhkLmFuc3dlcikpOwogICAgICBjLmFwcGVuZENoaWxkKHApOwogICAgICBpZiAoZC5tb2RlID09PSAnY3VyYXRlZCcgJiYgZC50aXRsZSkgYy5hcHBlbmRDaGlsZChlbCgncCcsICdtdXRlZCcsICfYp9mE2YXZiNi22YjYuTogJyArIGQudGl0bGUpKTsKICAgICAgaWYgKGQubm90aWNlKSB7IGNvbnN0IG4gPSBlbCgnZGl2JywgJ25vdGljZScsIGQubm90aWNlKTsgYy5hcHBlbmRDaGlsZChuKTsgfQogICAgICBpZiAoZC5ub3RlKSB7IGNvbnN0IG4gPSBlbCgnZGl2JywgJ25vdGljZSB3YXJuJywgJ9iu2YTYp9mBINio2YrZhiDYp9mE2LnZhNmF2KfYoTogJyArIGQubm90ZSk7IGMuYXBwZW5kQ2hpbGQobik7IH0KICAgICAgaWYgKGQuc2Nob2xhcikgeyBjb25zdCBuID0gZWwoJ2RpdicsICdub3RpY2Ugd2FybicsICfYp9mE2KPYrdmI2Lcg2KXZhtmDINiq2LPYo9mEINi52KfZhNmFINiq2KvZgiDYqNi52YTZhdmH2Iwg2KPZiCDYr9in2LEg2KfZhNil2YHYqtin2KHYjCDZhNij2YYg2KfZhNit2YPZhSDYudmE2Ykg2K3Yp9mE2Kkg2KjYudmK2YbZh9inINmF2K3Yqtin2Kwg2YHYqtmI2YkuJyk7IGMuYXBwZW5kQ2hpbGQobik7IH0KICAgICAgb3V0LmFwcGVuZENoaWxkKGMpOwogICAgfSBlbHNlIHsKICAgICAgY29uc3QgYyA9IGVsKCdkaXYnLCAnY2FyZCcpOwogICAgICBjLmFwcGVuZENoaWxkKGVsKCdwJywgJ2xhYmVsJywgJ9in2YTYs9ik2KfZhCcpKTsKICAgICAgYy5hcHBlbmRDaGlsZChlbCgncCcsICdhbnN3ZXInLCBxKSk7CiAgICAgIGlmIChkLm5vdGljZSkgYy5hcHBlbmRDaGlsZChlbCgnZGl2JywgJ25vdGljZSB3YXJuJywgZC5ub3RpY2UpKTsKICAgICAgb3V0LmFwcGVuZENoaWxkKGMpOwogICAgfQoKICAgIGlmIChkLnF1cmFuICYmIGQucXVyYW4ubGVuZ3RoKSB7CiAgICAgIGNvbnN0IGMgPSBlbCgnZGl2JywgJ2NhcmQnKTsKICAgICAgYy5hcHBlbmRDaGlsZChlbCgnaDInLCBudWxsLCAn2YXZhiDYp9mE2YLYsdii2YYnKSk7CiAgICAgIGQucXVyYW4uZm9yRWFjaCgodikgPT4gYy5hcHBlbmRDaGlsZChheWFoQ2FyZCh2KSkpOwogICAgICBvdXQuYXBwZW5kQ2hpbGQoYyk7CiAgICB9CiAgICBpZiAoZC5oYWRpdGggJiYgZC5oYWRpdGgubGVuZ3RoKSB7CiAgICAgIGNvbnN0IGMgPSBlbCgnZGl2JywgJ2NhcmQnKTsKICAgICAgYy5hcHBlbmRDaGlsZChlbCgnaDInLCBudWxsLCAn2YXZhiDYp9mE2LPZhtipJykpOwogICAgICBkLmhhZGl0aC5mb3JFYWNoKChoKSA9PiBjLmFwcGVuZENoaWxkKGhhZGl0aENhcmQoaCkpKTsKICAgICAgb3V0LmFwcGVuZENoaWxkKGMpOwogICAgfQogIH0gY2F0Y2ggKGUpIHsKICAgIG91dC5pbm5lckhUTUwgPSAnJzsKICAgIG91dC5hcHBlbmRDaGlsZChlbCgnZGl2JywgJ2NhcmQgZXJyJywgJ9mF2LQg2YLYp9iv2LEg2KPZiNi12YQg2YTZhNiz2YrYsdmB2LEuINis2LHZkdioINiq2KfZhtmKLicpKTsKICB9Cn0KJCgnI2Fza0Zvcm0nKS5hZGRFdmVudExpc3RlbmVyKCdzdWJtaXQnLCAoZSkgPT4gewogIGUucHJldmVudERlZmF1bHQoKTsKICBjb25zdCBxID0gJCgnI3EnKS52YWx1ZS50cmltKCk7CiAgaWYgKHEpIGFzayhxKTsKfSk7CmRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJyNjaGlwcyBidXR0b24nKS5mb3JFYWNoKChiKSA9PiBiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4geyAkKCcjcScpLnZhbHVlID0gYi50ZXh0Q29udGVudDsgYXNrKGIudGV4dENvbnRlbnQpOyB9KSk7CgovLyAtLS0tLS0tLS0tINio2K3YqyDYp9mE2YLYsdii2YYgLS0tLS0tLS0tLQokKCcjcXVyYW5Gb3JtJykuYWRkRXZlbnRMaXN0ZW5lcignc3VibWl0JywgYXN5bmMgKGUpID0+IHsKICBlLnByZXZlbnREZWZhdWx0KCk7CiAgY29uc3QgcSA9ICQoJyNxcScpLnZhbHVlLnRyaW0oKTsKICBpZiAoIXEpIHJldHVybjsKICBjb25zdCBvdXQgPSAkKCcjcXVyYW5PdXQnKTsgb3V0LmlubmVySFRNTCA9ICcnOwogIG91dC5hcHBlbmRDaGlsZChlbCgnZGl2JywgJ2NhcmQgbXV0ZWQnLCAn2KjZitiv2YjYseKApicpKTsKICBjb25zdCByID0gYXdhaXQgZmV0Y2goJy9hcGkvcXVyYW4/cT0nICsgZW5jb2RlVVJJQ29tcG9uZW50KHEpKTsKICBjb25zdCBkID0gYXdhaXQgci5qc29uKCk7CiAgb3V0LmlubmVySFRNTCA9ICcnOwogIGlmICghZC5yZXN1bHRzIHx8ICFkLnJlc3VsdHMubGVuZ3RoKSB7IG91dC5hcHBlbmRDaGlsZChlbCgnZGl2JywgJ2NhcmQgbXV0ZWQnLCAn2YXZgdmK2LQg2KLZitipINmB2YrZh9inINin2YTZg9mE2YXYp9iqINiv2YouINis2LHZkdioINmD2YTZhdipINij2YLYtdixLicpKTsgcmV0dXJuOyB9CiAgY29uc3QgYyA9IGVsKCdkaXYnLCAnY2FyZCcpOyBjLmFwcGVuZENoaWxkKGVsKCdoMicsIG51bGwsICfZhtiq2KfZitisINin2YTYqNit2KsgKCcgKyBkLnJlc3VsdHMubGVuZ3RoICsgJyknKSk7CiAgZC5yZXN1bHRzLmZvckVhY2goKHYpID0+IGMuYXBwZW5kQ2hpbGQoYXlhaENhcmQodikpKTsKICBvdXQuYXBwZW5kQ2hpbGQoYyk7Cn0pOwoKLy8gLS0tLS0tLS0tLSDYqNit2Ksg2KfZhNit2K/ZitirIC0tLS0tLS0tLS0KJCgnI2hhZGl0aEZvcm0nKS5hZGRFdmVudExpc3RlbmVyKCdzdWJtaXQnLCBhc3luYyAoZSkgPT4gewogIGUucHJldmVudERlZmF1bHQoKTsKICBjb25zdCBxID0gJCgnI2hxJykudmFsdWUudHJpbSgpOwogIGlmICghcSkgcmV0dXJuOwogIGNvbnN0IG91dCA9ICQoJyNoYWRpdGhPdXQnKTsgb3V0LmlubmVySFRNTCA9ICcnOwogIG91dC5hcHBlbmRDaGlsZChlbCgnZGl2JywgJ2NhcmQgbXV0ZWQnLCAn2KjZitiv2YjYseKApicpKTsKICBjb25zdCByID0gYXdhaXQgZmV0Y2goJy9hcGkvaGFkaXRoP3E9JyArIGVuY29kZVVSSUNvbXBvbmVudChxKSk7CiAgY29uc3QgZCA9IGF3YWl0IHIuanNvbigpOwogIG91dC5pbm5lckhUTUwgPSAnJzsKICBpZiAoIWQucmVzdWx0cyB8fCAhZC5yZXN1bHRzLmxlbmd0aCkgeyBvdXQuYXBwZW5kQ2hpbGQoZWwoJ2RpdicsICdjYXJkIG11dGVkJywgJ9mF2YHZiti0INit2K/ZitirINmB2YrZhyDYp9mE2YPZhNmF2KfYqiDYr9mKLicpKTsgcmV0dXJuOyB9CiAgY29uc3QgYyA9IGVsKCdkaXYnLCAnY2FyZCcpOyBjLmFwcGVuZENoaWxkKGVsKCdoMicsIG51bGwsICfZhtiq2KfZitisINin2YTYqNit2KsgKCcgKyBkLnJlc3VsdHMubGVuZ3RoICsgJyknKSk7CiAgZC5yZXN1bHRzLmZvckVhY2goKGgpID0+IGMuYXBwZW5kQ2hpbGQoaGFkaXRoQ2FyZChoKSkpOwogIG91dC5hcHBlbmRDaGlsZChjKTsKfSk7CgovLyAtLS0tLS0tLS0tINin2YTYpdiv2KfYsdipIC0tLS0tLS0tLS0KJCgnI2xvZ2luQnRuJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBhc3luYyAoKSA9PiB7CiAgY29uc3QgcGFzc3dvcmQgPSAkKCcjcHcnKS52YWx1ZTsKICBjb25zdCByID0gYXdhaXQgZmV0Y2goJy9hcGkvbG9naW4nLCB7IG1ldGhvZDogJ1BPU1QnLCBoZWFkZXJzOiB7ICdjb250ZW50LXR5cGUnOiAnYXBwbGljYXRpb24vanNvbicgfSwgYm9keTogSlNPTi5zdHJpbmdpZnkoeyBwYXNzd29yZCB9KSB9KTsKICBjb25zdCBkID0gYXdhaXQgci5qc29uKCk7CiAgaWYgKHIub2sgJiYgZC5vaykgewogICAgc2Vzc2lvblN0b3JhZ2Uuc2V0SXRlbSgnYWRtaW4nLCBwYXNzd29yZCk7CiAgICAkKCcjYWRtaW5Mb2dpbicpLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpOwogICAgJCgnI2FkbWluUGFuZWwnKS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTsKICAgIGxvYWRRdWVzdGlvbnMoKTsKICB9IGVsc2UgewogICAgJCgnI2xvZ2luTXNnJykudGV4dENvbnRlbnQgPSBkLmVycm9yIHx8ICfZg9mE2YXYqSDYp9mE2LPYsSDYutmE2LcnOwogIH0KfSk7Cgphc3luYyBmdW5jdGlvbiBsb2FkUXVlc3Rpb25zKCkgewogIGNvbnN0IHRva2VuID0gc2Vzc2lvblN0b3JhZ2UuZ2V0SXRlbSgnYWRtaW4nKTsKICBpZiAoIXRva2VuKSByZXR1cm47CiAgY29uc3QgciA9IGF3YWl0IGZldGNoKCcvYXBpL3F1ZXN0aW9ucycsIHsgaGVhZGVyczogeyAneC1hZG1pbic6IHRva2VuIH0gfSk7CiAgaWYgKCFyLm9rKSB7ICQoJyNxQ291bnQnKS50ZXh0Q29udGVudCA9ICfYp9mE2KzZhNiz2Kkg2KfZhtiq2YfYqtiMINin2K/YrtmEINiq2KfZhtmKLic7IHJldHVybjsgfQogIGNvbnN0IGQgPSBhd2FpdCByLmpzb24oKTsKICAkKCcjcUNvdW50JykudGV4dENvbnRlbnQgPSBkLnF1ZXN0aW9ucy5sZW5ndGggPyBkLnF1ZXN0aW9ucy5sZW5ndGggKyAnINiz2KTYp9mEINmF2K3Yqtin2Kwg2KXYrNin2KjYqScgOiAn2YXZgdmK2LQg2KPYs9im2YTYqSDZhdi52YTZgtipLic7CiAgY29uc3QgbGlzdCA9ICQoJyNxTGlzdCcpOyBsaXN0LmlubmVySFRNTCA9ICcnOwogIGQucXVlc3Rpb25zLmZvckVhY2goKGl0ZW0pID0+IHsKICAgIGNvbnN0IGRpdiA9IGVsKCdkaXYnLCAncWl0ZW0nKTsKICAgIGRpdi5hcHBlbmRDaGlsZChkb2N1bWVudC5jcmVhdGVUZXh0Tm9kZShpdGVtLnEpKTsKICAgIGRpdi5hcHBlbmRDaGlsZChlbCgnc21hbGwnLCBudWxsLCBuZXcgRGF0ZShpdGVtLmF0KS50b0xvY2FsZVN0cmluZygnYXItRUcnKSkpOwogICAgY29uc3QgYiA9IGVsKCdidXR0b24nLCAnZ2hvc3QnLCAn2KzYp9mI2Kgg2KfZhNiz2KTYp9mEINiv2YcnKTsgYi50eXBlID0gJ2J1dHRvbic7IGIuc3R5bGUubWFyZ2luVG9wID0gJzZweCc7CiAgICBiLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4geyAkKCcjYVEnKS52YWx1ZSA9IGl0ZW0ucTsgJCgnI2FBJykuZm9jdXMoKTsgd2luZG93LnNjcm9sbFRvKHsgdG9wOiBkb2N1bWVudC5ib2R5LnNjcm9sbEhlaWdodCwgYmVoYXZpb3I6ICdzbW9vdGgnIH0pOyB9KTsKICAgIGRpdi5hcHBlbmRDaGlsZChiKTsKICAgIGxpc3QuYXBwZW5kQ2hpbGQoZGl2KTsKICB9KTsKfQokKCcjcmVmcmVzaFEnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGxvYWRRdWVzdGlvbnMpOwoKJCgnI3B1YkJ0bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYXN5bmMgKCkgPT4gewogIGNvbnN0IHRva2VuID0gc2Vzc2lvblN0b3JhZ2UuZ2V0SXRlbSgnYWRtaW4nKTsKICBjb25zdCBib2R5ID0geyBxdWVzdGlvbjogJCgnI2FRJykudmFsdWUudHJpbSgpLCBhbnN3ZXI6ICQoJyNhQScpLnZhbHVlLnRyaW0oKSwgYXlhaHM6ICQoJyNhWScpLnZhbHVlLnRyaW0oKSwgaGFkaXRoczogJCgnI2FIJykudmFsdWUudHJpbSgpLCBub3RlOiAkKCcjYU4nKS52YWx1ZS50cmltKCkgfTsKICBjb25zdCBtc2cgPSAkKCcjcHViTXNnJyk7IG1zZy50ZXh0Q29udGVudCA9ICcnOwogIGlmICghYm9keS5xdWVzdGlvbiB8fCAhYm9keS5hbnN3ZXIpIHsgbXNnLnRleHRDb250ZW50ID0gJ9in2YTYs9ik2KfZhCDZiNin2YTYrNmI2KfYqCDZhdi32YTZiNio2YrZhic7IHJldHVybjsgfQogIGNvbnN0IHIgPSBhd2FpdCBmZXRjaCgnL2FwaS9hbnN3ZXInLCB7IG1ldGhvZDogJ1BPU1QnLCBoZWFkZXJzOiB7ICdjb250ZW50LXR5cGUnOiAnYXBwbGljYXRpb24vanNvbicsICd4LWFkbWluJzogdG9rZW4gfHwgJycgfSwgYm9keTogSlNPTi5zdHJpbmdpZnkoYm9keSkgfSk7CiAgY29uc3QgZCA9IGF3YWl0IHIuanNvbigpOwogIGlmIChyLm9rICYmIGQub2spIHsKICAgIG1zZy50ZXh0Q29udGVudCA9IGQuc2F2ZWQgPyAn2KfYqtmG2LTYsdiqLiDYo9mKINit2K8g2YrYs9ij2YQg2KfZhNiz2KTYp9mEINiv2Ycg2YfZitmE2KfZgtmK2YfYpy4nIDogJ9in2KrZhti02LHYqiDZgdmKINin2YTYsNin2YPYsdip2Iwg2KjYsyDYp9mE2K3Zgdi4INi52YTZiSDYp9mE2YXZhNmBINmB2LTZhCAo2YXYs9in2K3YqSDYp9mE2YPYqtin2KjYqSDYudmE2Ykg2KfZhNiz2YrYsdmB2LEpLic7CiAgICAkKCcjYVEnKS52YWx1ZSA9ICcnOyAkKCcjYUEnKS52YWx1ZSA9ICcnOyAkKCcjYVknKS52YWx1ZSA9ICcnOyAkKCcjYUgnKS52YWx1ZSA9ICcnOyAkKCcjYU4nKS52YWx1ZSA9ICcnOwogICAgbG9hZFF1ZXN0aW9ucygpOwogIH0gZWxzZSB7CiAgICBtc2cudGV4dENvbnRlbnQgPSBkLmVycm9yIHx8ICfYrdi12YQg2K7Yt9ijJzsKICB9Cn0pOwoKaWYgKHNlc3Npb25TdG9yYWdlLmdldEl0ZW0oJ2FkbWluJykpIHsKICAkKCcjYWRtaW5Mb2dpbicpLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpOwogICQoJyNhZG1pblBhbmVsJykuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7Cn0KPC9zY3JpcHQ+CjwvYm9keT4KPC9odG1sPgo=",
    "base64"
).toString("utf8");
const PORT = Number(process.env.PORT || 3000);
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const MODELS = [process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.0-flash']
    .filter(Boolean)
    .filter((v, i, a) => a.indexOf(v) === i);
const GEMINI_BASE = process.env.GEMINI_BASE || 'https://generativelanguage.googleapis.com';
const os = require('node:os');
const STORE_DIR = process.env.DATA_DIR || (process.env.VERCEL ? os.tmpdir() : __dirname);
const STORE_PATH = path.join(STORE_DIR, 'store.json');

// بيانات الموقع: data.bin (نفس بايتات data.json.gz). لو الملف مش موجود بنكتب سبب واضح
// في اللوج ونكمّل بصفحة شغالة بدل ما السيرفر يقع في حلقة كراش.
let BUNDLE = null;
let DATA_ERROR = '';
for (const name of ['data.bin', 'data.json.gz']) {
    const dataPath = path.join(__dirname, name);
    if (!fs.existsSync(dataPath)) continue;
    try {
        BUNDLE = JSON.parse(zlib.gunzipSync(fs.readFileSync(dataPath)).toString('utf8'));
        DATA_ERROR = '';
        console.log('[data] loaded ' + name + ' (' + fs.statSync(dataPath).size + ' bytes)');
        break;
    } catch (e) {
        DATA_ERROR = 'الملف ' + name + ' موجود بس مش مقروء: ' + e.message;
        console.error('[data] ERROR: ' + DATA_ERROR);
    }
}
if (!BUNDLE && !DATA_ERROR) {
    DATA_ERROR = 'مفيش ملف بيانات (data.bin) جنب server.js في ' + __dirname;
    console.error('[data] ERROR: ' + DATA_ERROR);
}
const QURAN = { surahs: (BUNDLE && BUNDLE.surahs) || [], ayahs: (BUNDLE && BUNDLE.ayahs) || [] };
const TAFSIR = (BUNDLE && BUNDLE.tafsir) || {};
const HADITH = (BUNDLE && BUNDLE.hadith) || [];
const LIB = (BUNDLE && BUNDLE.library) || [];
const CURATED_HADITH = (BUNDLE && BUNDLE.curatedHadith) || {};

const COLL = {
    bukhari: 'صحيح البخاري',
    muslim: 'صحيح مسلم',
    abudawud: 'سنن أبي داود',
    tirmidhi: 'سنن الترمذي',
    nasai: 'سنن النسائي',
    ibnmajah: 'سنن ابن ماجه',
};

const DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
function norm(s) {
    return (s || '')
        .replace(DIAC, '')
        .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
        .replace(/\u0649/g, '\u064A')
        .replace(/\u0629/g, '\u0647')
        .replace(/\u0624/g, '\u0648')
        .replace(/\u0626/g, '\u064A')
        .replace(/[^\u0621-\u064A0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
function loose(s) {
    return norm(s).replace(/[\u0627\u0648\u0649\u064A]/g, '').replace(/\s+/g, ' ').trim();
}
const STOP = new Set(
    'ما هل حكم في عن من علي الى إلى هو هي انا أنا يا و او أو ايه إيه لو كان كانت كيف ازاي إزاي ليه ليش امتي متى ان أن التي الذي مع ده دي بس ممكن عايز اعرف أعرف اقول أقول قول لي فيه فيها بيه عليها عليه اكون أكون يعمل بتاع ازاى شي شيء'.split(' ')
);
function tokens(q) {
    return norm(q).split(' ').filter((t) => t.length > 1 && !STOP.has(t));
}

const QN = QURAN.ayahs.map((s) => s.map((a) => norm(a)));
const QL = QN.map((s) => s.map((a) => loose(a)));
let HN = null;
let HL = null;
function ensureHadithIndex() {
    if (HN) return;
    HN = HADITH.map((h) => norm(h[3]));
    HL = HN.map((a) => loose(a));
}
const LIB_NORM = LIB.map((e) => ({ e, hay: norm(e.title + ' ' + (e.keys || []).join(' ') + ' ' + e.answer) }));

function searchQuran(q, limit = 4) {
    const tk = tokens(q);
    if (!tk.length) return [];
    let total = 0;
    const w = tk.map((t) => {
        const lt = loose(t);
        let df = 0;
        for (let s = 0; s < QN.length; s++) {
            const arr = QN[s];
            for (let a = 0; a < arr.length; a++) {
                if (arr[a].includes(t) || (lt.length >= 2 && QL[s][a].includes(lt))) { df++; break; }
            }
        }
        const idf = Math.log(6236 / (df + 1));
        total += idf;
        return { t, lt, idf };
    });
    if (total <= 0) return [];
    const out = [];
    for (let s = 0; s < QN.length; s++) {
        for (let a = 0; a < QN[s].length; a++) {
            let score = 0;
            for (const x of w) {
                if (QN[s][a].includes(x.t) || (x.lt.length >= 2 && QL[s][a].includes(x.lt))) score += x.idf;
            }
            if (score >= total * 0.45) out.push({ s: s + 1, a: a + 1, score });
        }
    }
    out.sort((x, y) => y.score - x.score || x.s - y.s || x.a - y.a);
    // نرفض الآيات اللي جايبها أقل من ٩٠٪ من أعلى نتيجة، عشان مانعرضش آيات مش متعلقة بالسؤال
    const bestScore = out.length ? out[0].score : 0;
    return out.filter((r) => r.score >= bestScore * 0.9).slice(0, limit).map((r) => ({
        s: r.s, a: r.a,
        text: QURAN.ayahs[r.s - 1][r.a - 1],
        tafsir: TAFSIR[r.s + ':' + r.a] || '',
        surah: QURAN.surahs[r.s - 1],
        url: 'https://quran.com/' + r.s + '/' + r.a,
    }));
}

function searchHadith(q, limit = 6) {
    const tk = tokens(q);
    if (!tk.length) return [];
    ensureHadithIndex();
    let total = 0;
    const w = tk.map((t) => {
        const lt = loose(t);
        let df = 0;
        for (let i = 0; i < HN.length; i++) {
            if (HN[i].includes(t) || (lt.length >= 2 && HL[i].includes(lt))) df++;
        }
        const idf = Math.log(HN.length / (df + 1));
        total += idf;
        return { t, lt, idf };
    });
    if (total <= 0) return [];
    const scored = [];
    for (let i = 0; i < HN.length; i++) {
        let score = 0;
        for (const x of w) {
            if (HN[i].includes(x.t) || (x.lt.length >= 2 && HL[i].includes(x.lt))) score += x.idf;
        }
        if (score >= total * 0.5) scored.push({ i, score });
    }
    scored.sort((a, b) => b.score - a.score || HN[a.i].length - HN[b.i].length);
    const seen = new Set();
    const out = [];
    for (const r of scored) {
        const h = HADITH[r.i];
        const key = h[0] + ':' + norm(h[3]).slice(0, 60);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({
            c: h[0], collection: COLL[h[0]] || h[0], n: h[1], grade: h[2] || '', text: h[3],
            url: 'https://sunnah.com/' + h[0] + ':' + h[1],
        });
        if (out.length >= limit) break;
    }
    return out;
}

const WEAK = new Set(
    'افضل أفضل نوع انواع أنواع دين ديني اسلام إسلام سلام السلام عليكم الشرع شرع مساله مسألة حكمه حكمها راي رأي حاجه حاجة حاله حالة شخص واحد ناس كتير قليل شويه شوية معني معنى فضل احد'.split(' ')
);

function stems(s) {
    return tokens(s)
        .map((t) => { let a = t; if (a.length > 4 && a.indexOf('لل') === 0) a = 'ال' + a.slice(2); a = a.replace(/^[وفبك]/, ''); const b = a.replace(/^ال/, ''); const o = b.length >= 3 ? b : a; return o.length >= 3 ? o : t; })
        .filter((t) => t.length > 1 && !WEAK.has(t));
}

function matchCurated(q, extra = []) {
    const qn = norm(q);
    if (!qn) return null;
    const qt = stems(q);
    if (!qt.length) return null;
    const qset = new Set(qt);
    let best = null;
    const all = LIB.concat(extra);
    for (const e of all) {
        const kset = new Set(stems((e.keys || []).join(' ')));
        const tset = new Set(stems(e.title || ''));
        let shared = 0;
        let longest = 0;
        let inTitle = 0;
        for (const t of qset) {
            if (kset.has(t)) {
                shared++;
                if (t.length > longest) longest = t.length;
            }
            if (tset.has(t)) inTitle++;
        }
        const strong = shared >= 2 || (shared === 1 && longest >= 5) || inTitle >= 2 || (qt.length <= 2 && shared >= 1 && longest >= 3 && inTitle >= 1);
        if (!strong) continue;
        const score = shared * 3 + inTitle * 2 + (qn === norm(e.title || '') ? 5 : 0);
        if (!best || score > best.score) best = { entry: e, score };
    }
    return best ? best.entry : null;
}

function evidenceForEntry(e) {
    const ayahs = (e.ayah || []).map((pair) => {
        const s = pair[0], a = pair[1];
        return {
            s, a, text: (QURAN.ayahs[s - 1] || [])[a - 1] || '', tafsir: TAFSIR[s + ':' + a] || '',
            surah: QURAN.surahs[s - 1], url: 'https://quran.com/' + s + '/' + a,
        };
    }).filter((x) => x.text);
    const hadiths = (e.hadith || []).map((pair) => {
        const c = pair[0], n = String(pair[1]);
        const cur = CURATED_HADITH[c + ':' + n];
        if (cur) return { c, collection: cur.c, n, grade: cur.g || '', text: cur.t, url: cur.url };
        const row = HADITH.find((h) => h[0] === c && h[1] === n);
        return row ? { c, collection: COLL[c], n, grade: row[2], text: row[3], url: 'https://sunnah.com/' + c + ':' + n } : null;
    }).filter(Boolean);
    return { ayahs, hadiths };
}

// التخزين: Upstash Redis عبر REST لو المتغيرين موجودين، وإلا ملف محلي.
const UPSTASH_URL = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || '';
const useRedis = Boolean(UPSTASH_URL && UPSTASH_TOKEN);
const K_QUESTIONS = 'askbidalil:questions';
const K_ANSWERS = 'askbidalil:answers';

async function redisCommand(cmd) {
    const r = await fetch(UPSTASH_URL, {
        method: 'POST',
        headers: { authorization: 'Bearer ' + UPSTASH_TOKEN, 'content-type': 'application/json' },
        body: JSON.stringify(cmd),
    });
    if (!r.ok) throw new Error('Upstash HTTP ' + r.status);
    const j = await r.json();
    if (j && j.error) throw new Error('Upstash: ' + j.error);
    return j ? j.result : null;
}

let STORE = { questions: [], answers: [] };
let STORE_AT = 0;
let STORE_READY = false;

function readLocalStore() {
    try {
        const v = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
        return { questions: Array.isArray(v.questions) ? v.questions : [], answers: Array.isArray(v.answers) ? v.answers : [] };
    } catch {
        return { questions: [], answers: [] };
    }
}

async function loadStore(force) {
    if (!useRedis) {
        STORE = readLocalStore();
        STORE_READY = true;
        return STORE;
    }
    if (!force && STORE_READY && Date.now() - STORE_AT < 15000) return STORE;
    try {
        const [q, a] = await Promise.all([redisCommand(['GET', K_QUESTIONS]), redisCommand(['GET', K_ANSWERS])]);
        STORE = {
            questions: q ? JSON.parse(q) : [],
            answers: a ? JSON.parse(a) : [],
        };
        if (!Array.isArray(STORE.questions)) STORE.questions = [];
        if (!Array.isArray(STORE.answers)) STORE.answers = [];
        STORE_AT = Date.now();
        STORE_READY = true;
    } catch (e) {
        console.error('[store] load failed: ' + e.message);
        if (!STORE_READY) STORE = { questions: [], answers: [] };
        STORE_READY = true;
    }
    return STORE;
}

async function saveStore() {
    if (useRedis) {
        try {
            await redisCommand(['SET', K_QUESTIONS, JSON.stringify(STORE.questions)]);
            await redisCommand(['SET', K_ANSWERS, JSON.stringify(STORE.answers)]);
            STORE_AT = Date.now();
            return true;
        } catch (e) {
            console.error('[store] save failed: ' + e.message);
            return false;
        }
    }
    try {
        fs.mkdirSync(STORE_DIR, { recursive: true });
        fs.writeFileSync(STORE_PATH, JSON.stringify(STORE, null, 1), 'utf8');
        return true;
    } catch (e) {
        console.error('[store] save failed: ' + e.message);
        return false;
    }
}

async function addQuestion(q) {
    const nq = norm(q);
    if (!nq) return;
    await loadStore();
    if (STORE.questions.some((x) => norm(x.q) === nq)) return;
    STORE.questions.unshift({ q, at: new Date().toISOString() });
    STORE.questions = STORE.questions.slice(0, 500);
    await saveStore();
}
function publishedAnswers() {
    return STORE.answers.map((a) => ({
        id: a.id, title: a.title, keys: a.keys || [], answer: a.answer,
        ayah: a.ayah || [], hadith: a.hadith || [], note: a.note || '', scholar: a.scholar ? 1 : 0,
    }));
}

const SYSTEM_PROMPT = [
    'أنت مساعد يجيب على أسئلة عن الإسلام بالعربية فقط.',
    'قواعد صارمة:',
    '1) لا تستخدم أي معلومة من معرفتك العامة. استخدم فقط النصوص المرفقة في "الأدلة".',
    '2) كل جملة فيها حكم أو معلومة لازم يتبعها مرجع من الأدلة بنفس الشكل: [Q:سورة:آية] للقرآن أو [H:المجموعة:رقم] للحديث.',
    '3) لو الأدلة مش كفاية للإجابة، اكتب: "الأدلة المتاحة مش كافية للإجابة على السؤال ده، والأفضل تسأل عالمًا." وما تخترعش إجابة.',
    '4) لو السؤال فيه خلاف بين المذاهب، اذكر إن المسألة خلافية واذكر موضع الخلاف باختصار من الأدلة.',
    '5) الجواب يكون من ٣ إلى ٦ جمل، واضح وبسيط، من غير حشو.',
    '6) لا تكتب أي مرجع مش موجود في الأدلة.',
].join('\n');

async function callGemini(question, evidence) {
    const blocks = [];
    for (const v of evidence.ayahs) {
        blocks.push('[Q:' + v.s + ':' + v.a + '] سورة ' + v.surah + ' الآية ' + v.a + ': ' + v.text + (v.tafsir ? '\nالتفسير الميسّر: ' + v.tafsir : ''));
    }
    for (const h of evidence.hadiths) {
        blocks.push('[H:' + h.c + ':' + h.n + '] ' + h.collection + ' حديث ' + h.n + (h.grade ? ' (' + h.grade + ')' : '') + ': ' + h.text);
    }
    const user = 'السؤال: ' + question + '\n\nالأدلة:\n' + blocks.join('\n\n');
    let lastErr = '';
    for (const model of MODELS) {
        try {
            const res = await fetch(
                GEMINI_BASE + '/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(GEMINI_KEY),
                {
                    method: 'POST',
                    headers: { 'content-type': 'application/json' },
                    body: JSON.stringify({
                        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
                        contents: [{ role: 'user', parts: [{ text: user }] }],
                        generationConfig: { temperature: 0.15, maxOutputTokens: 900, topP: 0.9 },
                    }),
                }
            );
            const data = await res.json();
            if (!res.ok) {
                lastErr = (data && data.error && data.error.message) || ('HTTP ' + res.status);
                if (res.status === 404) continue;
                return { ok: false, error: lastErr, model };
            }
            const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
            const text = parts.map((p) => p.text || '').join('').trim();
            if (!text) { lastErr = 'empty'; continue; }
            return { ok: true, text, model };
        } catch (e) {
            lastErr = e.message;
        }
    }
    return { ok: false, error: lastErr || 'no model available' };
}

function validateCitations(text, evidence) {
    const qok = new Set(evidence.ayahs.map((v) => 'Q:' + v.s + ':' + v.a));
    const hok = new Set(evidence.hadiths.map((h) => 'H:' + h.c + ':' + h.n));
    const cited = [...text.matchAll(/\[(Q|H):([^\]]{1,40})\]/g)].map((m) => m[1] + ':' + m[2].trim());
    const bad = cited.filter((c) => (c.startsWith('Q:') ? !qok.has(c) : !hok.has(c)));
    // لو الموديل قال إن الأدلة مش كفاية (وده مسموح بقاعدة رقم ٣) مفيش مراجع أصلًا،
    // فمانرفضهوش — ده رد صحيح ومقصود، وبنعرضه للزائر ونحفظ السؤال لصاحب الموقع.
    const refuse = cited.length === 0 && /(مش كفاي|مش كفايه|غير كفاي|غير كافيه|تسأل عالم|اسأل عالم|يسأل عالم)/.test(text);
    return { cited: [...new Set(cited)], bad, ok: cited.length > 0 && bad.length === 0, refuse };
}

function dedupeEvidence(list) {
    const seen = new Set();
    const out = [];
    for (const x of list) {
        const k = x && typeof x.s === 'number' ? 'Q:' + x.s + ':' + x.a : 'H:' + (x && x.c) + ':' + (x && x.n);
        if (seen.has(k)) continue;
        seen.add(k);
        out.push(x);
    }
    return out;
}

function mergeEvidence(keywordList, semanticList, cap) {
    const out = [];
    const seen = new Set();
    const keyOf = (x) => (x && typeof x.s === 'number' ? 'Q:' + x.s + ':' + x.a : 'H:' + (x && x.c) + ':' + (x && x.n));
    const n = Math.max(keywordList.length, semanticList.length);
    for (let i = 0; i < n; i++) {
        for (const list of [keywordList, semanticList]) {
            const x = list[i];
            if (!x) continue;
            const k = keyOf(x);
            if (seen.has(k)) continue;
            seen.add(k);
            out.push(x);
            if (out.length >= cap) return out;
        }
    }
    return out;
}

const EXPAND_PROMPT = [
    'أنت بتساعد محرك بحث بسيط في القرآن والسنة.',
    'خد سؤال الزائر وارجّع سطر واحد بس فيه من ٤ لـ٦ كلمات بحث بالعربية الفصحى مفصولة بفاصلة.',
    'اختار كلمات محتمل تكون موجودة في النص القرآني أو الحديثي (مثال: الصيام، الصوم، عرفة، فضل، حكم، كفارة، يمين).',
    'ممنوع أي شرح أو ترقيم أو جُمل. كلمات بس.',
].join('\n');

const JUDGE_PROMPT = [
    'أنت تحكم على ملاءمة أدلة لسؤال عن الإسلام.',
    'هتاخد سؤال الزائر وقائمة أدلة مرقّمة، وترجّع JSON بس بالشكل: {"keep":[أرقام الأدلة الملائمة]}',
    'خد الدليل بس لو نصه فعلاً بيتكلم عن نفس موضوع السؤال أو جزء منه. لو مش متأكد، ارميه.',
    'لو مفيش أي دليل ملائم ارجّع {"keep":[]}.',
    'ممنوع أي كلام برّه الـJSON.',
].join('\n');

async function callGeminiRaw(systemPrompt, userText, maxTokens) {
    let lastErr = '';
    for (const model of MODELS) {
        try {
            const res = await fetch(
                GEMINI_BASE + '/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(GEMINI_KEY),
                {
                    method: 'POST',
                    headers: { 'content-type': 'application/json' },
                    body: JSON.stringify({
                        systemInstruction: { parts: [{ text: systemPrompt }] },
                        contents: [{ role: 'user', parts: [{ text: userText }] }],
                        generationConfig: { temperature: 0, maxOutputTokens: maxTokens || 400, topP: 0.9 },
                    }),
                }
            );
            const data = await res.json();
            if (!res.ok) {
                lastErr = (data && data.error && data.error.message) || ('HTTP ' + res.status);
                if (res.status === 404) continue;
                return { ok: false, error: lastErr, model };
            }
            const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
            const text = parts.map((p) => p.text || '').join('').trim();
            if (!text) { lastErr = 'empty'; continue; }
            return { ok: true, text, model };
        } catch (e) {
            lastErr = e.message;
        }
    }
    return { ok: false, error: lastErr || 'no model available' };
}

async function expandQuery(question) {
    if (!GEMINI_KEY) return '';
    const r = await callGeminiRaw(EXPAND_PROMPT, 'السؤال: ' + question, 60);
    if (!r.ok) return '';
    return r.text.replace(/[\r\n]+/g, ' ').replace(/["'«».]/g, '').slice(0, 200).trim();
}

async function judgeEvidence(question, items) {
    if (!items.length) return [];
    const lines = items.map((it, i) => '[' + (i + 1) + '] ' + String(it.text || '').slice(0, 400));
    const user = 'السؤال: ' + question + '\n\nالأدلة:\n' + lines.join('\n');
    const r = await callGeminiRaw(JUDGE_PROMPT, user, 200);
    if (!r.ok) return items.map((it) => it.id);
    const m = r.text.match(/\{[\s\S]*\}/);
    if (!m) return items.map((it) => it.id);
    let keep = null;
    try { keep = JSON.parse(m[0]).keep; } catch { return items.map((it) => it.id); }
    if (!Array.isArray(keep)) return items.map((it) => it.id);
    const out = new Set();
    for (const n of keep) {
        const idx = Number(n);
        if (Number.isFinite(idx) && idx >= 1 && idx <= items.length) out.add(items[idx - 1].id);
    }
    return [...out];
}

// ---- بحث دلالي بالبصمات: بيشتغل بس لو data.vec و data.refs موجودين في الريبو ----
let VEC_DIMS = 768;
const EMB_MODEL = process.env.GEMINI_EMBED_MODEL || 'gemini-embedding-001';
// لو COHERE_API_KEY موجود، بصمة السؤال بتتحسب من Cohere (نفس المزوّد اللي بنى الملفات)
const COHERE_KEY = process.env.COHERE_API_KEY || '';
const COHERE_MODEL = process.env.COHERE_EMBED_MODEL || 'embed-v4.0';
const COHERE_BASE = process.env.COHERE_BASE || 'https://api.cohere.com';
// أو Jina لو المفتاح بتاعه هو اللي موجود
const JINA_KEY = process.env.JINA_API_KEY || '';
const JINA_MODEL = process.env.JINA_EMBED_MODEL || 'jina-embeddings-v5-text-small';
const JINA_BASE = process.env.JINA_BASE || 'https://api.jina.ai';
// عتبات بوابة الملاءمة: البصمات بترجع تشابه (cosine) من الضرب الداخلي على int8
const SEM_K = Number(process.env.SEM_K || 12);
const SEM_DROP_COS = Number(process.env.SEM_DROP_COS || 0.1);
const SEM_KEEP_COS = Number(process.env.SEM_KEEP_COS || 0.3);
const VEC_PATH = path.join(__dirname, 'data.vec');
const REFS_PATH = path.join(__dirname, 'data.refs');
let VEC = null;
let REFS = null;
let VEC_STATE = 0;

function ensureVectors() {
    if (VEC_STATE) return VEC;
    VEC_STATE = 2;
    try {
        if (!fs.existsSync(VEC_PATH) || !fs.existsSync(REFS_PATH)) {
            console.log('[vec] مفيش بصمات، هنستخدم البحث بالكلمات');
            return null;
        }
        const buf = fs.readFileSync(VEC_PATH);
        const refs = fs.readFileSync(REFS_PATH, 'utf8').split('\n').filter(Boolean);
        if (refs.length < 5000) {
            console.error('[vec] البصمات ناقصة (' + refs.length + ' بصمة)، هنستخدم البحث بالكلمات لحد ما تكتمل');
            return null;
        }
        // بنستنتج الأبعاد من حجم الملف، عشان يشتغل مع أي مزوّد (768 أو 1024)
        const guess = buf.length / refs.length;
        if (Number.isInteger(guess) && guess >= 64 && guess <= 4096) VEC_DIMS = guess;
        if (refs.length * VEC_DIMS !== buf.length) {
            console.error('[vec] حجم الملفات مش متوافق: ' + refs.length + ' × ' + VEC_DIMS + ' ≠ ' + buf.length);
            return null;
        }
        VEC = new Int8Array(buf.buffer, buf.byteOffset, buf.length);
        REFS = refs;
        VEC_STATE = 1;
        console.log('[vec] ' + refs.length + ' بصمة محمّلة');
        return VEC;
    } catch (e) {
        console.error('[vec] فشل تحميل البصمات: ' + e.message);
        return null;
    }
}

let HAD_MAP = null;
function hadithMap() {
    if (HAD_MAP) return HAD_MAP;
    HAD_MAP = new Map();
    for (const h of HADITH) HAD_MAP.set(h[0] + ':' + h[1], h);
    return HAD_MAP;
}

function ayahEvidence(s, a) {
    const text = (QURAN.ayahs[s - 1] || [])[a - 1];
    if (!text) return null;
    return { s, a, text, tafsir: TAFSIR[s + ':' + a] || '', surah: QURAN.surahs[s - 1], url: 'https://quran.com/' + s + '/' + a };
}

function refToEvidence(ref) {
    const p = String(ref).split(':');
    if (p[0] === 'Q') return ayahEvidence(Number(p[1]), Number(p[2]));
    if (p[0] === 'H') {
        const h = hadithMap().get(p[1] + ':' + p[2]);
        if (!h) return null;
        return { c: h[0], collection: COLL[h[0]] || h[0], n: h[1], grade: h[2] || '', text: h[3], url: 'https://sunnah.com/' + h[0] + ':' + h[1] };
    }
    return null;
}

async function embedQueryCohere(text) {
    try {
        const body = {
            model: COHERE_MODEL,
            texts: [String(text).slice(0, 900)],
            input_type: 'search_query',
            embedding_types: ['int8'],
            truncate: 'END',
        };
        if (!/v3/.test(COHERE_MODEL)) body.output_dimension = VEC_DIMS;
        const res = await fetch(COHERE_BASE + '/v2/embed', {
            method: 'POST',
            headers: { authorization: 'Bearer ' + COHERE_KEY, 'content-type': 'application/json' },
            body: JSON.stringify(body),
        });
        if (!res.ok) {
            console.error('[vec] cohere query embed HTTP ' + res.status);
            return null;
        }
        const data = await res.json();
        const e = (data && data.embeddings) || {};
        const raw = Array.isArray(e) ? e : e.int8 || e.float || null;
        const v = (raw && raw[0]) || [];
        if (v.length !== VEC_DIMS) {
            console.error('[vec] أبعاد غلط: ' + v.length + ' ≠ ' + VEC_DIMS);
            return null;
        }
        const q = new Int8Array(VEC_DIMS);
        if (Array.isArray(e) || e.int8) {
            for (let i = 0; i < VEC_DIMS; i++) q[i] = Math.max(-127, Math.min(127, Math.round(v[i])));
        } else {
            let n = 0;
            for (let i = 0; i < VEC_DIMS; i++) n += v[i] * v[i];
            n = Math.sqrt(n) || 1;
            for (let i = 0; i < VEC_DIMS; i++) q[i] = Math.max(-127, Math.min(127, Math.round((v[i] / n) * 127)));
        }
        return q;
    } catch (e) {
        console.error('[vec] cohere query embed فشل: ' + e.message);
        return null;
    }
}

async function embedQueryJina(text) {
    try {
        const res = await fetch(JINA_BASE + '/v1/embeddings', {
            method: 'POST',
            headers: { authorization: 'Bearer ' + JINA_KEY, 'content-type': 'application/json' },
            body: JSON.stringify({
                model: JINA_MODEL,
                task: 'retrieval.query',
                dimensions: VEC_DIMS,
                normalized: true,
                input: [String(text).slice(0, 900)],
            }),
        });
        if (!res.ok) {
            console.error('[vec] jina query embed HTTP ' + res.status);
            return null;
        }
        const data = await res.json();
        const rows = (data && data.data) || [];
        const v = (rows[0] && (rows[0].embedding || rows[0].embeddings)) || [];
        if (v.length !== VEC_DIMS) {
            console.error('[vec] أبعاد غلط: ' + v.length + ' ≠ ' + VEC_DIMS);
            return null;
        }
        const q = new Int8Array(VEC_DIMS);
        let n = 0;
        for (let i = 0; i < VEC_DIMS; i++) n += v[i] * v[i];
        n = Math.sqrt(n) || 1;
        for (let i = 0; i < VEC_DIMS; i++) q[i] = Math.max(-127, Math.min(127, Math.round((v[i] / n) * 127)));
        return q;
    } catch (e) {
        console.error('[vec] jina query embed فشل: ' + e.message);
        return null;
    }
}

async function embedQuery(text) {
    if (!ensureVectors()) return null;
    if (COHERE_KEY) return embedQueryCohere(text);
    if (JINA_KEY) return embedQueryJina(text);
    if (!GEMINI_KEY) return null;
    try {
        const res = await fetch(
            GEMINI_BASE + '/v1beta/models/' + EMB_MODEL + ':batchEmbedContents?key=' + encodeURIComponent(GEMINI_KEY),
            {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    requests: [
                        {
                            model: 'models/' + EMB_MODEL,
                            content: { parts: [{ text: String(text).slice(0, 900) }] },
                            taskType: 'RETRIEVAL_QUERY',
                            outputDimensionality: VEC_DIMS,
                        },
                    ],
                }),
            }
        );
        if (!res.ok) {
            console.error('[vec] query embed HTTP ' + res.status);
            return null;
        }
        const data = await res.json();
        const v = (data.embeddings && data.embeddings[0] && data.embeddings[0].values) || [];
        if (v.length !== VEC_DIMS) {
            console.error('[vec] أبعاد غلط: ' + v.length);
            return null;
        }
        let n = 0;
        for (let i = 0; i < VEC_DIMS; i++) n += v[i] * v[i];
        n = Math.sqrt(n) || 1;
        const q = new Int8Array(VEC_DIMS);
        for (let i = 0; i < VEC_DIMS; i++) q[i] = Math.max(-127, Math.min(127, Math.round((v[i] / n) * 127)));
        return q;
    } catch (e) {
        console.error('[vec] query embed فشل: ' + e.message);
        return null;
    }
}

function semanticRefs(qvec, k) {
    if (!ensureVectors() || !qvec) return [];
    const n = REFS.length;
    const scores = new Float32Array(n);
    for (let i = 0; i < n; i++) {
        let sc = 0;
        const base = i * VEC_DIMS;
        for (let d = 0; d < VEC_DIMS; d++) sc += VEC[base + d] * qvec[d];
        scores[i] = sc;
    }
    const idx = new Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    idx.sort((a, b) => scores[b] - scores[a]);
    return idx.slice(0, k).map((i) => ({ ref: REFS[i], score: scores[i] }));
}

const RL = new Map();
function rateLimited(ip) {
    const now = Date.now();
    const rec = RL.get(ip) || { t: now, n: 0 };
    if (now - rec.t > 3600000) { rec.t = now; rec.n = 0; }
    rec.n++;
    RL.set(ip, rec);
    return rec.n > 60;
}

function json(res, code, obj) {
    res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify(obj));
}
function readBody(req) {
    return new Promise((resolve) => {
        let d = '';
        req.on('data', (c) => { d += c; if (d.length > 200000) d = d.slice(0, 200000); });
        req.on('end', () => { try { resolve(d ? JSON.parse(d) : {}); } catch { resolve({}); } });
        req.on('error', () => resolve({}));
    });
}
const isAdmin = (req) => Boolean(ADMIN_PASSWORD) && req.headers['x-admin'] === ADMIN_PASSWORD;

async function handleAsk(req, res, body) {
    const question = String(body.question || '').trim().slice(0, 500);
    if (!question) return json(res, 400, { error: 'اكتب السؤال الأول' });
    const letterCount = (question.match(/[\u0621-\u064Aa-zA-Z]/g) || []).length;
    if (letterCount < 2) return json(res, 400, { error: 'اكتب سؤالك بالحروف عشان أقدر أساعدك' });
    const ip = req.socket.remoteAddress || 'x';
    if (rateLimited(ip)) return json(res, 429, { error: 'عدد الأسئلة كتير في وقت قصير. جرّب بعد شوية.' });

    await loadStore();
    const curated = matchCurated(question, publishedAnswers());
    if (curated) {
        const ev = evidenceForEntry(curated);
        return json(res, 200, {
            mode: 'curated', answer: curated.answer, title: curated.title,
            note: curated.note || '', scholar: Boolean(curated.scholar),
            quran: ev.ayahs, hadith: ev.hadiths,
        });
    }

    // تلات حاجات بالتوازي: توسيع السؤال، بصمة السؤال (لو البصمات موجودة)، والبحث بالكلمات.
    const [expanded, qvec, baseQ, baseH] = await Promise.all([
        expandQuery(question),
        embedQuery(question),
        Promise.resolve(searchQuran(question, 6)),
        Promise.resolve(searchHadith(question, 8)),
    ]);
    const extraQ = expanded ? searchQuran(expanded, 6) : [];
    const extraH = expanded ? searchHadith(expanded, 8) : [];
    const semQ = [];
    const semH = [];
    const cosById = new Map();
    for (const r of semanticRefs(qvec, SEM_K)) {
        const cos = r.score / (127 * 127 * VEC_DIMS);
        if (cos < SEM_DROP_COS) continue; // بعيد خالص: مش بنوصّله للموديل أصلًا
        const ev = refToEvidence(r.ref);
        if (!ev) continue;
        const id = typeof ev.s === 'number' ? 'Q:' + ev.s + ':' + ev.a : 'H:' + ev.c + ':' + ev.n;
        cosById.set(id, cos);
        if (typeof ev.s === 'number') semQ.push(ev);
        else semH.push(ev);
    }
    // بنخلط نتايج البحث بالكلمات مع نتايج البصمات بالتناوب، عشان ولا مصدر يزحم التاني
    const quran = mergeEvidence(baseQ.concat(extraQ), semQ, 8);
    const hadith = mergeEvidence(baseH.concat(extraH), semH, 10);
    const weak = quran.length === 0 && hadith.length === 0;

    if (!GEMINI_KEY) {
        await addQuestion(question);
        return json(res, 200, {
            mode: 'evidence', question, quran, hadith,
            answer: weak ? '' : 'دي أقرب النصوص اللي لقيتها لسؤالك، والنصوص نفسها هي الدليل.',
            notice: weak
                ? 'مفيش نصوص قريبة من سؤالك في القرآن ولا في كتب السنة المتاحة، والسؤال ده محتاج عالم.'
                : 'الإجابة المكتوبة بالموديل مش مفعّلة على النسخة دي، فبنعرض لك النصوص اللي اتلقّت. ولو المسألة فيها تفصيل فقهي، اسأل عالمًا.',
        });
    }

    // بوابة الملاءمة: الموديل يشوف الأدلة المرشّحة ويقول أيها فعلاً متعلق بالسؤال.
    const items = quran
        .map((v) => ({ id: 'Q:' + v.s + ':' + v.a, text: v.text }))
        .concat(hadith.map((h) => ({ id: 'H:' + h.c + ':' + h.n, text: h.text })));
    const keep = new Set(weak ? [] : await judgeEvidence(question, items));
    // لو الموديل مردّش ولا دليل، بنحتفظ بأقوى دليل دلالي لو تشابهه عالي، بدل ما نرمي دليل صح
    let gateFallback = false;
    if (!keep.size && cosById.size) {
        let bestId = '', bestCos = -1;
        for (const [id, c] of cosById) if (c > bestCos) { bestCos = c; bestId = id; }
        if (bestCos >= SEM_KEEP_COS) {
            keep.add(bestId);
            gateFallback = true;
            console.log('[gate] الموديل مردّش دليل، احتفظنا بأقوى دليل دلالي (' + bestId + ' cos=' + bestCos.toFixed(3) + ')');
        }
    }
    const quranK = quran.filter((v) => keep.has('Q:' + v.s + ':' + v.a));
    const hadithK = hadith.filter((h) => keep.has('H:' + h.c + ':' + h.n));

    if (!quranK.length && !hadithK.length) {
        await addQuestion(question);
        return json(res, 200, {
            mode: 'scholar',
            answer: 'الأدلة المتاحة مش كفاية للإجابة على السؤال ده، والأفضل تسأل عالمًا.',
            question, quran: [], hadith: [],
            notice: 'السؤال اتسجل عند صاحب الموقع عشان يجاوب عليه بنفسه.',
        });
    }

    // الدليل اللي جاي من البصمات بس (الموديل مردّهوش) بيتعرض من غير إجابة مكتوبة، بتحفّظ
    if (gateFallback) {
        await addQuestion(question);
        return json(res, 200, {
            mode: 'evidence', question, quran: quranK, hadith: hadithK,
            answer: 'دي أقرب النصوص اللي لقيتها لسؤالك.',
            notice: 'النص ده قريب من موضوع السؤال بس مش متأكد إنه بيجاوب عليه بالظبط، فمفيش إجابة مكتوبة. لو محتاج فتوى، اسأل عالمًا.',
        });
    }

    const ai = await callGemini(question, { ayahs: quranK, hadiths: hadithK });
    if (!ai.ok) {
        await addQuestion(question);
        return json(res, 200, {
            mode: 'evidence', question, quran: quranK, hadith: hadithK,
            answer: 'دي أقرب النصوص اللي لقيتها لسؤالك.',
            notice: 'الموديل مش متاح دلوقتي (' + ai.error + '). النصوص معروضة زي ما هي، والسؤال اتسجل في لوحة الإدارة.',
        });
    }
    const v = validateCitations(ai.text, { ayahs: quranK, hadiths: hadithK });
    if (v.refuse) {
        await addQuestion(question);
        return json(res, 200, {
            mode: 'scholar',
            answer: ai.text,
            question,
            quran: [],
            hadith: [],
            notice: 'السؤال اتسجل عند صاحب الموقع عشان يجاوب عليه بنفسه.',
        });
    }
    if (!v.ok) {
        await addQuestion(question);
        return json(res, 200, {
            mode: 'evidence', question, quran: quranK, hadith: hadithK,
            answer: 'دي أقرب النصوص اللي لقيتها لسؤالك.',
            notice: 'إجابة الموديل اتلغت لأنها استشهدت بمرجع مش موجود في النصوص اللي اتلقّت، والسؤال اتسجل في لوحة الإدارة.',
            rejected: ai.text,
        });
    }
    // نعرض بس الأدلة اللي الإجابة استشهدت بيها فعلاً.
    const cited = new Set(v.cited);
    const quranShown = quranK.filter((x) => cited.has('Q:' + x.s + ':' + x.a));
    const hadithShown = hadithK.filter((h) => cited.has('H:' + h.c + ':' + h.n));
    return json(res, 200, {
        mode: 'ai', answer: ai.text, question, quran: quranShown, hadith: hadithShown, model: ai.model,
        notice: 'الإجابة دي مكتوبة من النصوص اللي تحت بس، وكل مرجع فيها موجود في النصوص. ولو المسألة شخصية أو خلافية، اسأل عالمًا.',
    });
}
async function requestHandler(req, res) {
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    try {
        if (DATA_ERROR && url.pathname.startsWith('/api/')) {
            return json(res, 503, { error: 'قاعدة البيانات مش موجودة على السيرفر، فالسؤال مش هيتجاوب دلوقتي.', detail: DATA_ERROR });
        }
        if (url.pathname === '/api/ask' && req.method === 'POST') return handleAsk(req, res, await readBody(req));
        if (url.pathname === '/api/quran') return json(res, 200, { results: searchQuran(url.searchParams.get('q') || '', 12) });
        if (url.pathname === '/api/hadith') return json(res, 200, { results: searchHadith(url.searchParams.get('q') || '', 12) });
        if (url.pathname === '/api/login' && req.method === 'POST') {
            const b = await readBody(req);
            if (!ADMIN_PASSWORD) return json(res, 400, { error: 'مفيش كلمة سر متظبطة على السيرفر (ADMIN_PASSWORD).' });
            return json(res, b.password === ADMIN_PASSWORD ? 200 : 401, { ok: b.password === ADMIN_PASSWORD });
        }
        if (url.pathname === '/api/questions') {
            if (!isAdmin(req)) return json(res, 401, { error: 'unauthorized' });
            await loadStore(true);
            return json(res, 200, { questions: STORE.questions, answers: STORE.answers.length, storage: useRedis ? 'redis' : 'file' });
        }
        if (url.pathname === '/api/answer' && req.method === 'POST') {
            if (!isAdmin(req)) return json(res, 401, { error: 'unauthorized' });
            await loadStore(true);
            const b = await readBody(req);
            const ayah = String(b.ayahs || '').split(/[,،\s]+/).filter(Boolean).map((p) => {
                const m = p.match(/^(\d{1,3})[:：](\d{1,3})$/);
                if (!m) return null;
                const s = Number(m[1]), a = Number(m[2]);
                return (QURAN.ayahs[s - 1] || [])[a - 1] ? [s, a] : null;
            }).filter(Boolean);
            const hadith = String(b.hadiths || '').split(/[,،\s]+/).filter(Boolean).map((p) => {
                const m = p.toLowerCase().match(/^(bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah)[:：](.+)$/);
                if (!m) return null;
                return HADITH.some((h) => h[0] === m[1] && h[1] === m[2].trim()) ? [m[1], m[2].trim()] : null;
            }).filter(Boolean);
            if (!b.question || !b.answer) return json(res, 400, { error: 'السؤال والجواب مطلوبين' });
            if (!ayah.length && !hadith.length) return json(res, 400, { error: 'لازم دليل واحد على الأقل: آية أو حديث بمرجع صحيح' });
            const entry = {
                id: 'a' + Date.now(), title: String(b.title || b.question).slice(0, 120),
                keys: String(b.question).split(/\s+/).slice(0, 12),
                answer: String(b.answer).slice(0, 2000), ayah, hadith,
                note: String(b.note || '').slice(0, 800), scholar: Boolean(b.scholar),
                at: new Date().toISOString(),
            };
            STORE.answers.unshift(entry);
            STORE.questions = STORE.questions.filter((x) => norm(x.q) !== norm(b.question));
            const saved = await saveStore();
            return json(res, 200, { ok: true, saved, entry });
        }

        if (url.pathname === '/' || url.pathname === '/index.html' || url.pathname === '/api' || url.pathname === '/api/index') {
            res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
            res.end(INDEX_HTML);
            return;
        }
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('مش موجود');
    } catch (e) {
        console.error(e);
        json(res, 500, { error: 'حصل خطأ في السيرفر' });
    }
}

module.exports = requestHandler;

if (require.main === module) {
    http.createServer(requestHandler).listen(PORT, () => {
        console.log('اسأل بدليل شغال على http://localhost:' + PORT);
        console.log('القرآن: ' + QURAN.ayahs.length + ' سورة، التفسير: ' + Object.keys(TAFSIR).length + ' آية، الأحاديث: ' + HADITH.length);
        console.log('البصمات: ' + (COHERE_KEY ? 'Cohere ' + COHERE_MODEL : JINA_KEY ? 'Jina ' + JINA_MODEL : 'Gemini ' + EMB_MODEL) + (GEMINI_KEY ? ' / الإجابات: مفعّلة' : ' / الإجابات: مش مفعّلة (GEMINI_API_KEY مش موجود)'));
        console.log('لوحة الإدارة: ' + (ADMIN_PASSWORD ? 'مفعّلة' : 'مقفولة (ADMIN_PASSWORD مش موجود)'));
        console.log('التخزين: ' + (useRedis ? 'Upstash Redis' : 'ملف محلي (' + STORE_PATH + ')'));
        console.log('البصمات: ' + (ensureVectors() ? REFS.length + ' بصمة' : 'مش موجودة (بحث بالكلمات بس)'));
        if (DATA_ERROR) console.log('[data] ' + DATA_ERROR);
    });
}
