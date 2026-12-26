import { Button, Modal } from "react-bootstrap";
import { BsChevronLeft } from "react-icons/bs";
import "./ArtistPrdctActHistory.css";
import api from "../../api/api";
import { useEffect, useMemo, useRef, useState } from "react";
import { FiInfo } from "react-icons/fi";
import {getCodeNm} from "../../utils/commonUtils";
import { formatPeriod } from "../../utils/dateUtils";
import ArtistPrdctActDtls from "./ArtistPrdctActDtls";

const ACT_TY = "ACT_TY";
const ACT_TY_GROUP = "ACT_TY_GROUP";

export default function ArtistPrdctActHistory({mberNo, show, onHide}) {
    const [actTyList, setActTyList] = useState([]);

    const [actTyGroupList, setActTyGroupList] = useState([]);
    const [selectedFilter, setSelectedFilter] = useState("ALL");

    const [prdctActMap, setPrdctActMap] = useState({});

    const [error, setError] = useState(false);
    const [loading, setLoading] = useState(false);

    const [showPrdctActDtls, setShowPrdctActDtls] = useState(false);

    const [selectedPrdcActNo, setSeletedPrdcActNo] = useState(null);
    const [selectedPrdcSn, setSelectedPrdcSn] = useState(null);

    const retrievePrdctAct = async (signal) => {
        setPrdctActMap({});
        setLoading(true);
        setError(false);
        
        try {
            const prdctActResponse = await api.get("/prdct/act/hist", {
                params: {
                    mberNo: mberNo,
                    code: selectedFilter
                },
                signal
            });

            // 요청이 취소된 경우 상태 변경 방지
            if (signal.aborted) return;

            setPrdctActMap(prdctActResponse.data?.data ?? {});
        } catch (error) {
            // 요청 취소는 조회 실패로 처리하지 않음
            if (signal.aborted) return;

            console.error(error.response?.data?.message ?? "작품 활동 내역 조회 실패");
            setPrdctActMap({});
            setError(true);
        } finally {
            // 취소된 요청은 로딩 상태를 변경하지 않음
            if (!signal.aborted) {
                setLoading(false);
            }
        }
    };

    const handlePrdctActDetail = (item) => {
        setSeletedPrdcActNo(item.prdctActNo);
        setSelectedPrdcSn(item.prdctSn);
        setShowPrdctActDtls(true);
    };

    useEffect(() => {
        setActTyList([]);
        setActTyGroupList([]);
        setSelectedFilter("ALL");
        
        const retrieveCodeList = async () => {
            try {
                const [actTyResponse, actTyGroupResponse] = await Promise.all([
                    api.get("/codes/" + ACT_TY),
                    api.get("/codes/" + ACT_TY_GROUP)
                ]);
    
                setActTyList(actTyResponse.data?.data ?? []);
                setActTyGroupList(actTyGroupResponse.data?.data ?? []);
            } catch (error) {
                console.error(error.response?.data?.message ?? "조회 실패");
                setActTyList([]);
                setActTyGroupList([]);
            }
        };

        retrieveCodeList();
    }, []);

    useEffect(() => {
        if(!show || !mberNo) {
            setPrdctActMap({});
            setLoading(false);
            setError(false);
            return;
        }

        const controller = new AbortController();

        retrievePrdctAct(controller.signal);

        return () => controller.abort();
    }, [show, mberNo, selectedFilter]);

    const groupedList = useMemo(() => {
        return Object.entries(prdctActMap)
                .filter(([, items]) => items.length > 0)
                .sort(([yearA], [yearB]) =>
                    Number(yearB) - Number(yearA)
                );
    }, [prdctActMap]);

    const retrieve = () => {
        const controller = new AbortController();

        retrievePrdctAct(controller.signal);

        return () => controller.abort();
    };

    return (
        <>
            <Modal show={show} onHide={onHide} fullscreen scrollable className="pah-container">
                <Modal.Header className="pah-header">
                    <Button type="button" variant="link" className="pah-back-button" aria-label="뒤로가기" onClick={onHide}>
                        <BsChevronLeft/>
                    </Button>
                    <h1 className="pah-title">
                        작품 활동 내역
                    </h1>
                    <p className="pah-description">
                        작가의 전시, 수상, 레지던시 등 주요 활동을 확인해보세요.
                    </p>
                </Modal.Header>
                <Modal.Body className="pah-body">
                    <div className="pah-filter-list">
                        <Button
                            type="button"
                            variant="outline-secondary"
                            className={`pah-filter-button ${selectedFilter === "ALL" ? "active" : ""}`}
                            aria-pressed={selectedFilter === "ALL"}
                            onClick={() => setSelectedFilter("ALL")}
                        >
                            {"전체"}
                        </Button>

                        {actTyGroupList.map(actTyGroup => (
                            <Button
                                key={actTyGroup.code}
                                type="button"
                                variant="outline-secondary"
                                className={`pah-filter-button ${selectedFilter === actTyGroup.code ? "active" : ""}`}
                                aria-pressed={selectedFilter === actTyGroup.code}
                                onClick={() => setSelectedFilter(actTyGroup.code)}
                            >
                                {actTyGroup.codeNm}
                            </Button>
                        ))}
                    </div>

                    <div className="pah-history-box">
                        {loading ? (
                            <div className="pah-empty">
                                작품 활동 내역을 조회하고 있습니다.
                            </div>
                        ) : error ? (
                            <div className="pah-empty">
                                <FiInfo />
                                <span>
                                    작품 활동 내역 조회에 실패했습니다.
                                </span>
                            </div>
                        ) : groupedList.length === 0 ? (
                            <div className="pah-empty">
                                <FiInfo />
                                <span>
                                    등록된 작품 활동 내역이 없습니다.
                                </span>
                            </div>
                        ) : (
                            groupedList.map(([year, items]) => (
                                <section
                                    key={year}
                                    className="pah-year-group"
                                >
                                    <div className="pah-year">
                                        {year}
                                    </div>
                                    <div className="pah-timeline">
                                        {items.map((item, index) => (
                                            <article
                                                key={`${item.prdctActNo}-${item.prdctSn}}`}
                                                className="pah-timeline-item"
                                            >
                                                <div className="pah-timeline-marker">
                                                    <span className="pah-timeline-dot" />
                                                </div>
                                                <div className="pah-activity-content"
                                                    role="button"
                                                    tabIndex={0}
                                                    onClick={() => handlePrdctActDetail(item)}
                                                    onKeyDown={(e) => {
                                                        if(e.key === "Enter" || e.key === " ") {
                                                            e.preventDefault();
                                                            handlePrdctActDetail(item);
                                                        }
                                                    }}
                                                >
                                                    <div className="pah-activity-info">
                                                        <div className="pah-activity-heading">
                                                            <span className="pah-activity-type">
                                                                {getCodeNm(actTyList, item.actTyCode)}
                                                            </span>
                                                            <span className="pah-activity-title">
                                                                {item.actNm}
                                                            </span>
                                                        </div>
                                                        <div className="pah-activity-location">
                                                            {item.actPlace}
                                                        </div>
                                                    </div>
                                                    <div className="pah-activity-period">
                                                        {formatPeriod(item.actBgnde, item.actEndde)}
                                                    </div>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                </section>
                            ))
                        )}
                    </div>
                    <div className="pah-footer">
                        <FiInfo />
                        <span>
                            연도별로 정렬된 최신 활동 순입니다.
                        </span>
                    </div>
                </Modal.Body>
            </Modal>

            {showPrdctActDtls && <ArtistPrdctActDtls
                prdctActNo={selectedPrdcActNo}
                prdctSn={selectedPrdcSn}
                mberNo={mberNo}
                show={showPrdctActDtls}
                onHide={() => setShowPrdctActDtls(false)}
                onSaved={retrieve}
            />}
        </>
    );
}