import { Button, Dropdown, Image, Modal, Spinner } from "react-bootstrap";
import { BsChevronLeft, BsChevronRight } from "react-icons/bs";
import "./ArtistPrdctAll.css";
import { FiChevronDown, FiGrid, FiHeart, FiImage, FiList, FiUser } from "react-icons/fi";
import { useCallback, useEffect, useRef, useState } from "react";
import api from "../../api/api";
import ArtistPrdctDtls from "./ArtistPrdctDtls";
import { getCodeNm, formatCount } from "../../utils/commonUtils";
import { FaHeart } from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";

const PAGE_SIZE = 10;

const SORT_TYPE_MAP = {
    LATEST: "최신순",
    OLDEST: "오래된순",
    TITLE: "제목순"
}

const UNIT = "UNIT";

export default function ArtistPrdctAll({writrDtls, show, onHide}) {
    const [error, setError] = useState("");
    const [flwwError, setFlwwError] = useState("");
    const [likeError, setLikeError] = useState("");
    const [prdctCo, setPrdctCo] = useState(0);
    const [likeCo, setLikeCo] = useState(0);
    const [flwwCo, setFlwwCo] = useState(0);
    const [flwwAt, setFlwwAt] = useState("N");
    const [prdctListList, setPrdctListList] = useState([]);
    const [userRespnsProcessDtls, setUserRespnsProcessDtls] = useState(null);
    const [unitList, setUnitList] = useState([]);

    const [loading, setLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);

    /* Modal 내부 스크롤 영역 */
    const scrollRef = useRef(null);

    /* 추가 조회 여부 */
    const hasMoreRef = useRef(true);

    /* 작품 목록 조회 요청 취소 */
    const abortControllerRef = useRef(null);

    /* 다음 조회 페이지 */
    const pageRef = useRef(1);

    /* 중복 조회 방지 */
    const loadingRef = useRef(false);

    /* 좋아요 중복 처리 방지 */
    const likeLoadingRef = useRef(new Set());

    /* 팔로우 중복 처리 방지 */
    const flwwingRef = useRef(false);

    /* Modal 변경 및 종료 후 이전 처리 결과 반영 방지 */
    const sessionRef = useRef(0);

    /* 하단 감지 영역 */
    const observerRef = useRef(null);

    const [flwwing, setFlwwing] = useState(false);
    const [sortType, setSortType] = useState("LATEST");
    const [viewType, setViewType] = useState("LIST");

    const [selectedPrdct, setSelectedPrdct] = useState(null);

    const [likeLoading, setLikeLoading] = useState({});


    const {user} = useAuth();

    useEffect(() => {
        const session = ++ sessionRef.current;

        setError("");
        setFlwwError("");
        setLikeError("");
        setPrdctCo(0);
        setLikeCo(0);
        setFlwwCo(0);
        setFlwwAt("N");
        setPrdctListList([]);
        // setUserRespnsProcessDtls(null);
        setUnitList([]);

        setSelectedPrdct(null);

        setFlwwing(false);
        setLikeLoading({});

        flwwingRef.current = false;
        likeLoadingRef.current.clear();

        if(!show || !writrDtls?.mberNo) {
            setSortType("LATEST");
            setViewType("LIST");

            setLoading(false);
            setHasMore(true);

            return;
        }

        const controller = new AbortController();
        const signal = controller.signal;

        const retrieve = async () => {
            try {
                const unitResponse = await api.get("/codes/" + UNIT, {signal});

                if(signal.aborted) return;

                setUnitList(unitResponse.data?.data ?? []);
            } catch (error) {
                if(signal.aborted || error.code === "ERR_CANCELED") return;

                console.error("단위코드 조회 오류", error);
                
                setUnitList([]);
            }
        }

        retrieve();

        return () => {
            controller.abort();

            if(sessionRef.current === session) {
                sessionRef.current += 1;
            }
        };
    }, [show, writrDtls?.mberNo]);

    const retrievePrdctList = useCallback(async () => {
        if(!show || !writrDtls?.mberNo || loadingRef.current || !hasMoreRef.current) {
            return;
        }

        loadingRef.current = true;
        setLoading(true);
        setError("");
        
        const currentPage = pageRef.current;
        const controller = new AbortController();

        abortControllerRef.current = controller;
        const signal = controller.signal;

        try {
            const response = await api.get("/artist/prdct/all", {
                params: {
                    mberNo: writrDtls.mberNo,
                    page: currentPage,
                    size: PAGE_SIZE,
                    sortType: sortType
                },
                signal
            });

            if(signal.aborted) return;

            const data = response.data?.data;
            const list = data?.prdctListOutDtoList ?? [];


            console.log(data?.prdctListOutDtoList);

            const totalCount = Number(data?.prdctCo ?? 0);

            setPrdctCo(totalCount);
            if(currentPage === 1) {
                setLikeCo(Number(data?.likeCo ?? 0));
                setFlwwCo(Number(data?.flwwCo ?? 0));
                setFlwwAt(data?.flwwAt ?? "N");
                setUserRespnsProcessDtls(
                    data?.userRespnsProcessDtlsOutDto ?? null
                );
            }
            
            setPrdctListList((prev) => {
                if(currentPage === 1) {
                    return list;
                }

                const existingKeys = new Set(
                    prev.map(item => `${item.prdctListNo}-${item.prdctNo}-${item.mberNo}`)
                );

                const newList = list.filter(item => {
                    const key = `${item.prdctListNo}-${item.prdctNo}-${item.mberNo}`;
                    return !existingKeys.has(key);
                });

                return [...prev, ...newList];
            });

            const more = list.length === PAGE_SIZE && currentPage * PAGE_SIZE < totalCount;

            hasMoreRef.current = more;

            setHasMore(more);

            /* 다음 조회 페이지 */
            pageRef.current = currentPage + 1;
        } catch (error) {
            if(signal.aborted || error.code === "ERR_CANCELED") return;

            setError(error.response?.data?.message ?? "작품 목록 조회 중 오류가 발생했습니다.");
            // setPrdctListList([]);
            // setUserRespnsProcessDtls(null);
        } finally {
            if (abortControllerRef.current === controller) {
                abortControllerRef.current = null;
                loadingRef.current = false;
                if (!signal.aborted) {
                    setLoading(false);
                }
            }
        }

    }, [show, writrDtls?.mberNo, sortType]);

    /* ========================================
        최초 작품 조회 및 정렬 변경
    ======================================== */
    useEffect(() => {
        if(!show || !writrDtls?.mberNo) {
            return;
        }

        /* 기존 요청 취소 */
        abortControllerRef.current?.abort();
        abortControllerRef.current = null;

        /* 페이지 초기화 */
        pageRef.current = 1;

        /* 조회 상태 초기화 */
        loadingRef.current = false;

        hasMoreRef.current = true;

        setPrdctListList([]);
        setUserRespnsProcessDtls(null);

        setHasMore(true);
        setError("");
        
        /* 스크롤 최상단 이동 */
        if(scrollRef.current) {
            scrollRef.current.scrollTop = 0;
        }

        /* 최초 PAGE_SIZE 건 조회 */
        retrievePrdctList();

        return () => {
            abortControllerRef.current?.abort();
            abortControllerRef.current = null;
            loadingRef.current = false;
        }

    }, [show, writrDtls?.mberNo, sortType, retrievePrdctList]);

    useEffect(() => {
        if(!show || loading || error || !hasMore || selectedPrdct || prdctListList.length === 0) {
            return;
        }

        const root = scrollRef.current;
        const target = observerRef.current;

        if(!root || !target) {
            return;
        }

        const observer = new IntersectionObserver(
            entries => {
                const entry = entries[0];

                if(entry.isIntersecting && !loadingRef.current && hasMoreRef.current) {
                    retrievePrdctList();
                }
            }, {
                root,
                rootMargin: "0px 0px 150px 0px",
                threshold: 0
            }
        );

        observer.observe(target);

        return () => {
            observer.disconnect();
        }
    }, [show, loading, error, hasMore, selectedPrdct, prdctListList.length, retrievePrdctList]);

    const handleFlww = async () => {
        if(!user?.mberNo || !writrDtls?.mberNo || user.mberNo === writrDtls.mberNo || flwwingRef.current) {
            return;
        }

        const session = sessionRef.current;
        flwwingRef.current = true;

        setFlwwing(true);
        setFlwwError("");

        const nextFlwwAt = flwwAt === "Y" ? "N" : "Y";

        try {
            let response;
            if(flwwAt === "Y") {
                if (!userRespnsProcessDtls?.processDtlsNo) {
                    setFlwwError("팔로우 처리 정보를 찾을 수 없습니다.");
                    return;
                }
                response = await api.put("/user/respns/change/" + userRespnsProcessDtls.processDtlsNo);
            } else {
                const iEtcBindingInDto = {
                    userRespnsProcessDtlsInDto: {
                        trgetMberNo: writrDtls.mberNo,
                        heartProcessCode: "ARTS", //작가
                        userRespnsCode: "FLLW" //팔로우
                    }
                }
                response = await api.post("/user/respns/artist/regist", iEtcBindingInDto);
            }

            if (session !== sessionRef.current) {
                return;
            }

            /* 팔로우 처리 정보 갱신 */
            if (nextFlwwAt === "Y") {
                setUserRespnsProcessDtls(response.data?.data?.userRespnsProcessDtlsOutDto ?? null);
            } else {
                setUserRespnsProcessDtls(null);
            }

            setFlwwAt(nextFlwwAt);
            setFlwwCo(prev => Math.max(0, prev + (nextFlwwAt === "Y" ? 1 : -1)));

            console.log(response.data?.message ?? "팔로우 여부 작업 성공" );
        } catch (error) {
            if (session !== sessionRef.current) {
                return;
            }
            setFlwwError(error.response?.data?.message ?? "팔로우 처리 중 오류가 발생했습니다.");
        } finally {
            if (session === sessionRef.current) {
                flwwingRef.current = false;
                setFlwwing(false);
            }
        }
    };

    const handleSortChange = (eventKey) => {
        if(!eventKey || eventKey === sortType) return;

        setSortType(eventKey);
    };

    const handleViewType = () => {
        setViewType(prev => prev === "LIST" ? "GRID" : "LIST");
    };

    const handlePrdctDtls = (item) => {
        setSelectedPrdct({
            prdctListNo: item.prdctListNo,
            prdctNo: item.prdctNo,
            mberNo: item.mberNo
        });
    };

    const handleLike = async (item) => {
        if (!user?.mberNo) {
            setLikeError("로그인 후 이용할 수 있습니다.");
            return;
        }

        const key = `${item.prdctListNo}-${item.prdctNo}-${item.mberNo}`;

        if(likeLoadingRef.current.has(key)) {
            return;
        }

        const session = sessionRef.current;

        const nextLikeAt = item.likeAt === "Y" ? "N" : "Y";

        likeLoadingRef.current.add(key);

        setLikeLoading(prev => ({
            ...prev,
            [key]: true
        }));
        
        setLikeError("");

        try {
            let response;
            let processDtlsNo = null;

            if (item.likeAt === "Y") {
                if (!item.processDtlsNo) {
                    setLikeError("좋아요 처리 정보를 찾을 수 없습니다.");
                    return;
                }
                const userRespnsEtcBindingInDto = {
                    userRespnsProcessDtlsInDto: {
                        processDtlsNo: item.processDtlsNo
                    },
                    prdctListInDto: {
                        prdctListNo: item.prdctListNo,
                        prdctNo: item.prdctNo,
                        mberNo: item.mberNo
                    }
                };
    
                response = await api.post("/user/respns/prdct/change", userRespnsEtcBindingInDto);
            } else {
                const prdctListInDto = {
                    prdctListNo: item.prdctListNo,
                    prdctNo: item.prdctNo,
                    mberNo: item.mberNo,
                    sj: item.sj,
                    heartProcessCode: "ARTW",
                    userRespnsCode: "LIKE",
                    ntcnAt: "Y"
                };
                response = await api.post("/user/respns/prdct/regist", prdctListInDto);
                
                processDtlsNo = response.data?.data?.processDtlsNo;
            }

            if(session !== sessionRef.current) {
                return;
            }

            if (nextLikeAt === "Y" && !processDtlsNo) {
                setLikeError(
                    "좋아요 등록 결과를 확인할 수 없습니다. 목록을 다시 조회해 주세요."
                );
                return;
            }

            setPrdctListList((prev) => prev.map((prdct) => {
                if(prdct.prdctListNo !== item.prdctListNo ||
                    prdct.prdctNo !== item.prdctNo ||
                    prdct.mberNo !== item.mberNo
                ) {
                    return prdct;
                }

                return {
                    ...prdct,
                    processDtlsNo,
                    likeAt: nextLikeAt,
                    // likeCo: Math.max(0, Number(prdct.likeCo ?? 0) + (nextLikeAt === "Y" ? 1 : -1))
                }
            }));

            setLikeCo(prev => {
                return Math.max(0, Number(prev ?? 0) + (nextLikeAt === "Y" ? 1 : -1)); 
            });
            
            console.log(response.data?.message);
        } catch (error) {
            if (session !== sessionRef.current) {
                return;
            }

            setLikeError(
                error.response?.data?.message ||
                "좋아요 처리 중 오류가 발생했습니다."
            );
        } finally {
            if (session === sessionRef.current) {
                likeLoadingRef.current.delete(key);
                setLikeLoading(prev => {
                    const next = {...prev};

                    delete next[key];

                    return next;
                })
            }
        }
    };

    return (
        <>
            <Modal show={show} onHide={onHide} fullscreen className="apa-container" aria-labelledby="apa-title">
                <Modal.Header className="apa-header">
                    <Button type="button" variant="link" onClick={onHide} className="apa-back-button" aria-label="뒤로가기">
                        <BsChevronLeft/>
                    </Button>
                    <Modal.Title id="apa-title" className="apa-title">
                        작품 전체 보기
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body ref={scrollRef} className="apa-body">
                    {writrDtls && (
                        <div className="apa-artist-card">
                            <div className="apa-artist-image-box">
                                {writrDtls?.fileUrl ? (
                                    <Image
                                        src={writrDtls.fileUrl}
                                        alt={writrDtls.nm ?? "작성자 프로필"}
                                        className="apa-artist-image"
                                        roundedCircle
                                    />
                                ) : (
                                    <div className="apa-artist-default">
                                        <FiUser aria-hidden="true" />
                                    </div>
                                )}
                            </div>
                            <div className="apa-artist-info">
                                <div className="apa-artist-name">
                                    {writrDtls.nm || "-"}
                                </div>
                                <div className="apa-artist-type">
                                    {writrDtls.writrTyNm || "-"}
                                </div>
                                <div className="apa-artist-description">
                                    {writrDtls.selfIntrcn || "-"}
                                </div>
                                <div className="apa-artist-statistics">
                                    <div className="apa-stat-item">
                                        <FiImage className="apa-stat-icon"
                                        />
                                        <span>
                                            작품{" "}
                                            {Number(prdctCo ?? 0).toLocaleString("ko-KR")}
                                        </span>
                                    </div>
                                    <span className="apa-stat-divider" />
                                    <div className="apa-stat-item">
                                        <FiHeart className="apa-stat-icon"
                                        />
                                        <span>
                                            {formatCount(likeCo)}
                                        </span>
                                    </div>
                                </div>
                                <div className="apa-follow-area">
                                    {user?.mberNo && writrDtls?.mberNo && user.mberNo !== writrDtls?.mberNo && (
                                        <Button
                                            type="button"
                                            variant="outline-primary"
                                            onClick={handleFlww}
                                            className={`apa-follow-button ${flwwAt === "Y" ? "active" : ""}`}
                                            disabled={flwwing ||
                                                    (loading && prdctListList.length === 0) ||
                                                    (!!error && prdctListList.length === 0)}
                                            aria-pressed={flwwAt === "Y"}
                                        >
                                            {flwwAt === "Y" ? "팔로잉" : "팔로우"}
                                        </Button>
                                    )}
                                    <span className="apa-follower-count">
                                        팔로워{" "}
                                        {Number(flwwCo ?? 0).toLocaleString("ko-KR")}
                                        명
                                    </span>
                                </div>
                                {flwwError && (
                                    <div
                                        className="apa-load-error"
                                        role="alert"
                                    >
                                        {flwwError}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="apa-list-header">
                        <div className="apa-total-count">
                            전체{" "}
                            <span className="apa-count-number">
                                {prdctCo}
                            </span>
                            개 작품
                        </div>
                        <div className="apa-list-options">
                            <Dropdown
                                className="apa-sort-box"
                                align="end"
                                onSelect={handleSortChange}
                            >
                                <Dropdown.Toggle
                                    id="apa-sort-dropdown"
                                    variant="light"
                                    className="apa-sort-toggle"
                                    disabled={flwwing}
                                >
                                    {SORT_TYPE_MAP[sortType]}
                                    <FiChevronDown
                                        className="apa-sort-icon"
                                    />
                                </Dropdown.Toggle>
                                <Dropdown.Menu className="apa-sort-menu">
                                    {Object.entries(SORT_TYPE_MAP).map(
                                        ([code, name]) => (
                                            <Dropdown.Item
                                                key={code}
                                                eventKey={code}
                                                active={sortType === code}
                                                className="apa-sort-item"
                                            >
                                                {name}
                                            </Dropdown.Item>
                                        )
                                    )}
                                </Dropdown.Menu>
                            </Dropdown>

                            <Button
                                type="button"
                                variant="light"
                                className="apa-view-button"
                                onClick={handleViewType}
                                aria-label={viewType === "LIST" ? "격자형 보기" : "목록형 보기"}
                            >
                                {viewType === "LIST" ? (
                                    <FiGrid />
                                ) : (
                                    <FiList />
                                )}
                            </Button>
                        </div>
                    </div>
                    {likeError && (
                        <div
                            className="apa-load-error"
                            role="alert"
                        >
                            {likeError}
                        </div>
                    )}
                    {prdctListList.length > 0 && (
                        <div
                            className={`apa-prdct-list ${viewType === "GRID" ? "apa-grid-view" : "apa-list-view"}`}
                        >
                            {prdctListList.map(item => (
                                <div
                                    key={`${item.prdctListNo}-${item.prdctNo}-${item.mberNo}`}
                                    className="apa-prdct-item"
                                >
                                    <div className="apa-prdct-image-box">
                                        <button
                                            type="button"
                                            className="apa-prdct-image-button"
                                            onClick={() => handlePrdctDtls(item)}
                                        >
                                            {item.fileUrl ? (
                                                <Image
                                                    src={item.fileUrl}
                                                    alt={item.sj}
                                                    className="apa-prdct-image"
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <div className="apa-prdct-default">
                                                    <FiImage />
                                                </div>
                                            )}
                                        </button>
                                        <Button
                                            type="button"
                                            variant="link"
                                            className={`apa-like-button ${item.likeAt === "Y" ? "active" : ""}`}
                                            onClick={() => handleLike(item)}
                                            disabled={!!likeLoading[`${item.prdctListNo}-${item.prdctNo}-${item.mberNo}`]}
                                            aria-label={`${item.sj} 좋아요`}
                                            aria-pressed={item.likeAt === "Y"}
                                        >
                                            {item.likeAt === "Y" ? (
                                                <FaHeart />
                                            ) : (
                                                <FiHeart />
                                            )}
                                        </Button>
                                    </div>
                                    <button
                                        type="button"
                                        className="apa-prdct-content"
                                        onClick={() => handlePrdctDtls(item)}
                                    >
                                        <div className="apa-prdct-info">
                                            <div className="apa-prdct-title">
                                                {item.sj}
                                            </div>
                                            <div className="apa-prdct-technique">
                                                {item.mnfctTechnic}
                                            </div>
                                            <div className="apa-prdct-size">
                                                {item.mgBegin}{" × "}{item.mgEnd}{" "}{getCodeNm(unitList, item.unitCode)}
                                            </div>
                                        </div>
                                        {viewType === "LIST" && (
                                            <div className="apa-prdct-arrow">
                                                <BsChevronRight/>
                                            </div>
                                        )}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                {/* 무한 스크롤 감지 영역 */}
                <div
                    ref={observerRef}
                    className="apa-observer"
                    aria-hidden="true"
                />
                {/* 조회 중 */}
                {loading && (
                    <div
                        className="apa-loading"
                        role="status"
                    >
                        <Spinner
                            animation="border"
                            size="sm"
                        />

                        <span>
                            {prdctListList.length === 0
                                ? "작품을 불러오는 중입니다."
                                : "작품을 더 불러오는 중입니다."}
                        </span>
                    </div>
                )}


                {/* 조회 오류 */}
                {!loading && error && (
                    <div className="apa-load-error">

                        <span>{error}</span>

                        <Button
                            type="button"
                            variant="outline-secondary"
                            className="apa-retry-button"
                            onClick={retrievePrdctList}
                        >
                            다시 시도
                        </Button>

                    </div>
                )}


                {/* 등록된 작품 없음 */}
                {!loading &&
                    !error &&
                    !hasMore &&
                    prdctListList.length === 0 && (

                        <div className="apa-empty">

                            <FiImage />

                            <span>
                                등록된 작품이 없습니다.
                            </span>

                        </div>

                    )}
                </Modal.Body>
            </Modal>

            {show && selectedPrdct && (
                <ArtistPrdctDtls
                    prdctListNo={selectedPrdct.prdctListNo}
                    prdctNo={selectedPrdct.prdctNo}
                    mberNo={selectedPrdct.mberNo}
                    show={true}
                    onHide={() => setSelectedPrdct(null)}
                />
            )}
        </>
    );
}