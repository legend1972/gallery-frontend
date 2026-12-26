export const formatTime = (dt, now = new Date()) => {
    if(!dt) {
        return "";
    }

    const dtTime = new Date(dt)
    const diffMs = now.getTime() - dtTime.getTime();

    const diffMinutes = Math.floor(diffMs / (60 * 1000));
    const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
    const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

    if(diffMinutes < 1) {
        return "방근 전";
    }

    if(diffMinutes < 60) {
        return `${diffMinutes}분 전`;
    }

    if(diffHours < 24) {
        return `${diffHours}시간 전`;
    }

    if(diffDays === 1) {
        return `어제 ${dtTime.toLocaleTimeString(
            "ko-KR",
            {
                hour: "2-digit", //시간을 2자리로 출력
                minute: "2-digit", //분을 2자리로 출력
                hour12: false //오전, 오후 방식이 아닌 24시간제 의미
            }
        )}`;
    }

    return dtTime.toLocaleDateString(
        "ko-KR",
        {
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }
    );
};

export const formatTimeChange = (time) => {
    if(!time || time.length < 4) {
        return "";
    }

    return `${time.substring(0, 2)}:${time.substring(2, 4)}`;
}

export const formatTimeReChange = (time) => {
    if(!time || time.length < 5) {
        return "";
    }

    return `${time.substring(0, 2)}${time.substring(3, 5)}00`;
}

export const formatDate = (value) => {
    return value ? normalizeDate(value).replaceAll("-", ".") : "";
}

export const normalizeDate = (value) => {
    if(!value) return "";

    return String(value).slice(0, 10);
}

export const formatWeekDay = (value) => {
    if(!value) return "";

    const date = new Date(`${value}T00:00:00`);

    if(Number.isNaN(date.getTime)) return value;

    const weekDay = ["일", "월", "화", "수", "목", "금", "토"];

    return (
        `${date.getFullYear()}. ` +
        `${String(date.getMonth() + 1).padStart(2, "0")}. ` +
        `${String(date.getDate()).padStart(2, "0")} ` +
        `(${weekDay[date.getDay()]})`
    );
}

// 활동 기간 표시
export const formatPeriod = (beginDate, endDate) => {

    const begin = formatDate(beginDate);
    const end = formatDate(endDate);

    if (endDate === "9999-12-31") {
        return `${begin} ~ 현재`;
    }

    if (!begin) return end;
    if (!end) return begin;

    return `${begin} ~ ${end}`;
};

// 활동 기간 표시
export const formatPeriodWeek = (bgnde, endde) => {

    if (!bgnde && !endde) return "";

    if (!endde || bgnde === endde) {
        return formatDateWeek(bgnde);
    }

    return `${formatDateWeek(bgnde)} ~ ${formatDateWeek(endde)}`;
};

export const formatDateWeek = (date) => {

    if (!date) return "";

    const value = String(date).substring(0, 10);

    if (value === "9999-12-31") {
        return "현재";
    }

    const [year, month, day] = value.split("-");

    const localDate = new Date(
        Number(year),
        Number(month) - 1,
        Number(day)
    );

    const week = ["일", "월", "화", "수", "목", "금", "토"];

    return `${year}.${month}.${day} (${week[localDate.getDay()]})`;
};

/**
 * 날짜 및 시간을 YYYY.MM.DD HH:mm 형식으로 변환
 */
export const formatDateTime = (dateTime) => {
    if (!dateTime) return "";

    const date = new Date(dateTime);

    if (Number.isNaN(date.getTime())) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hour = String(date.getHours()).padStart(2, "0");
    const minute = String(date.getMinutes()).padStart(2, "0");

    return `${year}.${month}.${day} ${hour}:${minute}`;
};