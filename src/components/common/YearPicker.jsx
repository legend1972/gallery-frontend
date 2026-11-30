import { useEffect, useRef, useState } from "react";
import { FiCalendar, FiChevronDown, FiChevronLeft, FiChevronRight, FiX } from "react-icons/fi";

import "./YearPicker.css";

// 제작 연도 선택 달력
export default function YearPicker ({ value, onChange }) {
    const currentYear = new Date().getFullYear();
    const [open, setOpen] = useState(false);
    const [decade, setDecade] = useState(
    Math.floor((Number(value) || currentYear) / 10) * 10);
    const ref = useRef(null);

    useEffect(() => {
        if (!open) return;

        const onDown = (event) => {
        if (!ref.current?.contains(event.target)) {
            setOpen(false);
        }
        };

        const onKey = (event) => {
            if (event.key === "Escape") setOpen(false);
        };

        document.addEventListener("pointerdown", onDown);
        document.addEventListener("keydown", onKey);

        return () => {
            document.removeEventListener("pointerdown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    useEffect(() => {
        if (value) {
            setDecade(Math.floor(Number(value) / 10) * 10);
        }
    }, [value]);

    const choose = (year) => {
        onChange(String(year));
        setOpen(false);
    };

    return (
        <div className="awr-year-field" ref={ref}>
            <button
                type="button"
                className={`awr-year-trigger ${open ? "active" : ""}`}
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-label="제작 연도 선택"
            >
                <span>
                <FiCalendar />
                {value ? `${value}년` : "제작 연도를 선택하세요"}
                </span>
                <FiChevronDown />
            </button>

            {open && (
                <div className="awr-year-popup">
                <div className="awr-year-title">
                    <strong>연도 선택</strong>
                    <button
                    type="button"
                    className="awr-icon-button"
                    onClick={() => setOpen(false)}
                    aria-label="닫기"
                    >
                    <FiX />
                    </button>
                </div>

                <div className="awr-decade">
                    <button
                    type="button"
                    onClick={() => setDecade((v) => v - 10)}
                    aria-label="이전 10년"
                    >
                    <FiChevronLeft />
                    </button>

                    <strong>{decade}년대</strong>

                    <button
                    type="button"
                    onClick={() => setDecade((v) => v + 10)}
                    aria-label="다음 10년"
                    >
                    <FiChevronRight />
                    </button>
                </div>

                <div className="awr-year-grid">
                    {Array.from(
                    { length: 10 },
                    (_, i) => decade + i
                    ).map((year) => (
                    <button
                        key={year}
                        type="button"
                        className={
                        String(year) === value ? "selected" : ""
                        }
                        aria-pressed={String(year) === value}
                        onClick={() => choose(year)}
                    >
                        {year}
                    </button>
                    ))}
                </div>

                <button
                    type="button"
                    className="awr-current-year"
                    onClick={() => choose(currentYear)}
                >
                    올해 선택 ({currentYear})
                </button>
                </div>
            )}
        </div>
        );
};