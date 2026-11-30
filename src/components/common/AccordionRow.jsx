import { FiChevronsDown } from "react-icons/fi";
import "./AccordionRow.css";

// 아코디언 공통 컴포넌트
export default function AccordionRow({
    id,
    title,
    Icon,
    required = false,
    open,
    onToggle,
    children,
}) {
    return (
        <div
        className={`awr-accordion-item ${
            open ? "expanded" : ""
        }`}
        >
        <button
            type="button"
            className="awr-accordion-trigger"
            onClick={() => onToggle(id)}
            aria-expanded={open}
            aria-controls={`awr-panel-${id}`}
        >
            <span className="awr-accordion-label">
            <Icon />
            {title}
            {required && (
                <b className="awr-required">*</b>
            )}
            </span>

            <FiChevronsDown
            className={`awr-accordion-chevron ${
                open ? "up" : ""
            }`}
            />
        </button>

        {open && (
            <div
            id={`awr-panel-${id}`}
            className="awr-accordion-content"
            >
            {children}
            </div>
        )}
        </div>
    );
}