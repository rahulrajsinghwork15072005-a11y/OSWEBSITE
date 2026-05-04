# OS Visualizer by RRS  
**An interactive operating system algorithm visualizer — pure HTML, CSS & vanilla JavaScript.**  
Simulate CPU scheduling, deadlock handling, disk scheduling, memory management, and IPC problems — all with retro Y2K aesthetics, animated charts, and live metrics.

---

## 🎯 Overview

|                      |                                                              |
|----------------------|--------------------------------------------------------------|
| **Type**             | OS algorithm simulation & visualisation toolkit              |
| **Platform**         | Web browser (Chrome, Firefox, Edge, Safari)                  |
| **Technology**       | HTML5, CSS3, vanilla JavaScript, Chart.js – no heavy frameworks |
| **Controls**         | Mouse & keyboard (buttons, sliders, inputs)                  |
| **License**          | Educational & personal use                                   |

---

## ✨ Features

### ⚡ CPU Scheduling (Gantt + Metrics Dashboard)
- **10 algorithms** – FCFS, SJF (non‑preemptive), SRTF, Priority (NP & Preemptive), Round Robin, HRRN, LJF, MLFQ, EDF
- **Animated Gantt chart** with idle‑gap highlighting, colour‑coded segments, and step‑by‑step playback
- **Ready queue & process state diagram** updated live at each time unit
- **Live metrics** – avg waiting time, turnaround, response, CPU utilisation, throughput, makespan
- **Interactive process table** – add, edit, remove processes; change arrival, burst, priority, deadline, colour
- **Timeline slider** – scrub through the schedule; pause/play, step back/forward
- **Mini charts** – waiting time per process, turnaround time per process, CPU utilisation timeline (Chart.js)

### ⛓️ Deadlock (Banker’s + Detection)
- **Banker’s Algorithm** – dynamic matrices for Allocation, Maximum, Available; safety check with step‑by‑step output
- **Simulate resource request** – test if a request can be granted safely
- **Deadlock Detection** – input allocation/request matrices; detect cycles
- **Enhanced wait‑for graph** – canvas drawing of processes and resources with directed edges; cycle highlighting
- **Resolution suggestions** – preempt or terminate processes

### 💽 Disk Scheduling
- **6 algorithms** – FCFS, SSTF, SCAN, C‑SCAN, LOOK, C‑LOOK
- **Animated disk arm** sweeping across tracks; requests marked on the radius
- **Seek path graph** – time‑based line chart of head movement
- **Comparison mode** – side‑by‑side total seek movement bar chart (Chart.js)
- Configurable start track, max track, and request list

### 🧠 Memory Management
- **Page replacement** – FIFO, LRU, Optimal, Clock (Second Chance), LFU
- **Animated frame state** over reference string; fault heatmap showing hit/miss pattern
- **Segmentation visualiser** – dynamic memory blocks with fragmentation stats; add/remove/compact segments
- **Virtual memory map** – process address space layout (stack, heap, code, etc.) for selectable processes

### 📊 Algorithm Comparison
- **Compare all CPU algorithms** – side‑by‑side bar charts for avg wait, turnaround, throughput
- **Rankings** – identifies best performer based on waiting time
- **Export / Import** – save session (processes, requests, ref string) as JSON; import later
- **Save Gantt as PNG** – download the current Gantt chart image
- **Generate text report** – dump schedule statistics to a file

### 🔗 IPC & Synchronisation
- **Producer‑Consumer** – animated buffer with semaphore counters; start/stop/reset
- **Readers‑Writers** – live visualisation of shared database with reader/writer state
- **Dining Philosophers** – configurable count, strategies (naive, resource hierarchy, arbitrator); starvation warning
- **Semaphore Visualizer** – step through wait/signal; animated threads and queue

### 🎨 Presentation
- **Retro Y2K / Windows XP aesthetic** – taskbar, start button, window frames, gradient buttons, noise & scanline overlays
- **Fully responsive** – adapts to different screen sizes
- **Real‑time clock** in system tray

---

## 🚀 How to Run

1. **Clone or download** the repository.
2. Open `index.html` in a modern browser.
3. No server, no build step – works straight from the file system.

> Chart.js is loaded via CDN (included in `<script>` tag). An internet connection is required on first load to fetch the library; after that it may be cached.

---

## 🎮 Usage

- **Tabs** – switch between CPU, Deadlock, Disk, Memory, Compare, IPC using the taskbar buttons.
- **Controls** – each module has its own toolbar with dropdowns, inputs, and action buttons.
- **Animation** – after scheduling, use the playback controls (Play, Step, Reset) and the timeline slider.
- **Process table** – edit values inline; they update the simulation.
- **Right‑click** or **hover** for tooltips (where provided).

---

## 🧠 Technical Highlights

### Algorithms
- All scheduling algorithms are implemented from scratch in pure JavaScript (no external algorithm libraries).
- Banker’s safety check, deadlock detection, and page replacement follow standard OS textbook logic.
- IPC simulations run on `setInterval`‑based ticks with random event generation to mimic real‑time concurrency.

### Rendering
- Gantt chart, disk arm, memory maps, philosopher circles, semaphore diagrams – all drawn on `<canvas>` with custom drawing functions.
- Charts (bar, line) use Chart.js for the comparison graphs and mini‑metrics.
- CSS‑only effects for the retro aesthetic (gradients, shadows, scanlines, noise overlay).

### State Management
- Global `processes` array and algorithm‑specific state objects.
- No framework – all UI updates are imperative DOM manipulations or canvas redraws.
- Session export bundles the current state into JSON.

### Performance
- Animations run at configurable speed (ms/step). Canvas redraws are targeted and efficient.
- Responsive canvas sizing uses `parentElement.clientWidth` to avoid stretch distortion.

---

## 📁 File Structure

- **`index.html`** – Structure, all UI elements, embedded Chart.js CDN, and links to CSS/JS.
- **`style.css`** – Complete Y2K theme, layout, responsive rules, canvas constraints.
- **`script.js`** – All algorithm logic, canvas drawing, event handling, simulation engines.
- **`README.md`** – Documentation.

All core code is in three files – fully portable.

---

## 🎨 Customization

- **Process colours** – edit the `PROC_COLORS` array at the top of `script.js`.
- **Default values** – modify the initial `processes` array, disk requests, or reference string.
- **Speed** – change the `animationSpeed` default (400 ms).
- **Theme** – tweak CSS variables in `:root` to adjust colours, accents, and gradients.
- **Algorithm parameters** – many constants (quantum, priorities, deadlines) are exposed in the UI.

---

## 👤 Author

**Rahul Raj Singh**  
- GitHub: [https://github.com/rahulrajsinghwork15072005-a11y](https://github.com/rahulrajsinghwork15072005-a11y)  
- LinkedIn: [https://www.linkedin.com/in/rahul-raj-singh-57442a3b3/](https://www.linkedin.com/in/rahul-raj-singh-57442a3b3/)  
- Email: rahulrajsingh.work.15072005@gmail.com

---

## 🧾 License

This project is provided for educational purposes.  
Feel free to use, modify, and share. No warranty.

**Keep the algorithms running – the OS never sleeps. 🖥️**
