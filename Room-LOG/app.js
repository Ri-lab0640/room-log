
const STORAGE_KEY = "room-log-v1";

let events = [];

try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (Array.isArray(saved)) {
        events = saved.filter(e =>
            e &&
            /^[2-8]0[1235]$/.test(e.room) &&
            Number.isFinite(e.time) &&
            ["record", "reset"].includes(e.type)
        );
    }
} catch (error) {
    console.error(error);
}

let mode = "record";
let tab = "rooms";
let toastTimer;

const $ = id => document.getElementById(id);

// データの保存

function saveData() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(events)
        );
        return true;
    } catch (error) {
        console.error(error);
        alert("記録を保存できませんでした。");
        return false;
    }
}

// 時刻の表示

function formatTime(time) {
    return new Date(time).toLocaleTimeString("ja-JP", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "Asia/Tokyo"
    });
}

// 経過時間の計算

function elapsedTime(time) {
    const minutes = Math.max(
        0,
        Math.floor((Date.now() - time) / 60000)
    );

    if (minutes < 60) {
        return minutes + "分";
    }

    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;

    return hours + "h" +
        String(rest).padStart(2, "0") + "m";
}

// 清掃履歴の取得

function getRecords() {
    return events.filter(e => e.type === "record");
}

// 部屋の現在の記録を取得

function getActiveRecord(room) {
    const event = events.find(e => e.room === room);

    if (event && event.type === "record") {
        return event;
    }

    return null;
}

// 操作完了メッセージ

function showToast(message) {
    const toast = $("toast");

    clearTimeout(toastTimer);

    toast.textContent = message;
    toast.hidden = false;

    toastTimer = setTimeout(() => {
        toast.hidden = true;
    }, 1200);
}

// 部屋をタップしたとき

function tapRoom(room) {
    if (mode === "reset") {
        if (!getActiveRecord(room)) return;

        events.unshift({
            room: room,
            time: Date.now(),
            type: "reset"
        });

        if (!saveData()) {
            events.shift();
            return;
        }

        showToast(room + " リセット完了");

    } else {
        events.unshift({
            room: room,
            time: Date.now(),
            type: "record"
        });

        if (!saveData()) {
            events.shift();
            return;
        }

        showToast(room + " 記録完了");
    }

    render();
}

// 部屋一覧の作成

function createRooms() {
    const grid = $("roomGrid");
    grid.innerHTML = "";

    for (let floor = 8; floor >= 2; floor--) {
        const row = document.createElement("div");
        row.className = "floor-row";

        const label = document.createElement("div");
        label.className = "floor-label";
        label.textContent = floor + "F";

        row.appendChild(label);

        [1, 2, 3, 5].forEach(number => {
            const room = String(floor * 100 + number);

            const button = document.createElement("button");
            button.className = "room";
            button.id = "room-" + room;

            button.innerHTML = `
                <span class="room-number">${room}</span>
                <span class="room-elapsed">—</span>
                <span class="room-time">--:--</span>
            `;

            button.addEventListener("click", () => {
                tapRoom(room);
            });

            row.appendChild(button);
        });

        grid.appendChild(row);
    }
}

// 部屋一覧の更新

function updateRooms() {
    document.querySelectorAll(".room").forEach(button => {
        const room = button.id.replace("room-", "");
        const record = getActiveRecord(room);

        const elapsed = button.querySelector(".room-elapsed");
        const time = button.querySelector(".room-time");

        button.classList.toggle("recorded", Boolean(record));

        elapsed.textContent = record
            ? elapsedTime(record.time)
            : "—";

        time.textContent = record
            ? formatTime(record.time)
            : "--:--";
    });
}

// 清掃回数と直近の記録

function updateHeader() {
    const records = getRecords();
    const latest = records[0];

    $("totalCount").textContent = records.length;

    $("latestRoom").textContent = latest
        ? latest.room
        : "---";

    $("latestTime").textContent = latest
        ? formatTime(latest.time)
        : "--:--";

    $("latestElapsed").textContent = latest
        ? elapsedTime(latest.time)
        : "—";

    $("undoButton").disabled = events.length === 0;
    $("endButton").disabled = events.length === 0;
}

// 清掃履歴の表示

function updateHistory() {
    const records = getRecords();
    const list = $("historyList");
    const scroll = list.scrollTop;

    list.innerHTML = "";

    if (records.length === 0) {
        list.innerHTML =
            '<div class="empty">まだ清掃記録がありません</div>';
        return;
    }

    records.forEach(record => {
        const item = document.createElement("div");
        item.className = "history-item";

        item.innerHTML = `
            <span class="history-room">
                ${record.room}
            </span>
            <span class="history-time">
                ${formatTime(record.time)}
            </span>
            <span class="history-elapsed">
                ${elapsedTime(record.time)}前
            </span>
        `;

        list.appendChild(item);
    });

    list.scrollTop = scroll;
}

// 清掃記録・個別リセット切り替え

function setMode(newMode) {
    mode = newMode;

    $("recordMode").classList.toggle(
        "active", mode === "record"
    );

    $("resetMode").classList.toggle(
        "active", mode === "reset"
    );

    $("resetNotice").hidden = mode !== "reset";
}

$("recordMode").addEventListener("click", () => {
    setMode("record");
});

$("resetMode").addEventListener("click", () => {
    setMode("reset");
});

$("finishReset").addEventListener("click", () => {
    setMode("record");
});

// 部屋一覧・清掃履歴切り替え

function setTab(newTab) {
    tab = newTab;

    $("roomsView").hidden = tab !== "rooms";
    $("historyView").hidden = tab !== "history";

    $("roomsTab").classList.toggle(
        "active", tab === "rooms"
    );

    $("historyTab").classList.toggle(
        "active", tab === "history"
    );

    setMode("record");
    render();
}

$("roomsTab").addEventListener("click", () => {
    setTab("rooms");
});

$("historyTab").addEventListener("click", () => {
    setTab("history");
});

// 直前の操作を取り消す

$("undoButton").addEventListener("click", () => {
    if (!events.length) return;

    const removed = events.shift();

    if (!saveData()) {
        events.unshift(removed);
        return;
    }

    render();

    showToast(removed.room + " 操作取消");
});

// 勤務終了

$("endButton").addEventListener("click", () => {
    const count = getRecords().length;

    const confirmed = confirm(
        "今回の清掃回数：" + count + "回\n\n" +
        "勤務を終了して、すべての記録を消去しますか？"
    );

    if (!confirmed) return;

    const previous = events;
    events = [];

    if (!saveData()) {
        events = previous;
        return;
    }

    setMode("record");
    setTab("rooms");

    showToast("お疲れさまでした！");
});

// 画面全体の更新

function render() {
    updateHeader();
    updateRooms();

    if (tab === "history") {
        updateHistory();
    }
}

// アプリ起動

createRooms();
render();

// 経過時間を自動更新

setInterval(render, 1000);

document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
        render();
    }
});

window.addEventListener("pageshow", render);

// オフライン対応

if (
    "serviceWorker" in navigator &&
    location.protocol !== "file:"
) {
    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("./sw.js")
            .catch(console.error);
    });
}
