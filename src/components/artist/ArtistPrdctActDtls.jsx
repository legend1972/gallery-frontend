import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Image, Modal } from "react-bootstrap";
import { BsChevronLeft } from "react-icons/bs";
import api from "../../api/api";
import "./ArtistPrdctActDtls.css";
import { FiX, FiAlertCircle, FiCalendar, FiChevronDown, FiChevronLeft, FiChevronRight, FiChevronUp, FiImage, FiInfo, FiLink, FiMapPin, FiPhone, FiTrash2 } from "react-icons/fi";
import {getCodeNm, getSafeUrl} from "../../utils/commonUtils";
import { formatPeriodWeek } from "../../utils/dateUtils";

import ArtistPrdctActRegister from "./ArtistPrdctActRegister";

const ACT_TY = "ACT_TY";
const ROLE = "ROLE";
const IMAGE_TY = "IMAGE_TY";

export default function ArtistPrdctActDtls({prdctActNo, prdctSn, mberNo, show, onHide, onSaved}) {
    const [actTyList, setActTyList] = useState([]);
    const [roleList, setRoleList] = useState([]);
    const [imageTyList, setImageTyList] = useState([]);

    const [prdctAct, setPrdctAct] = useState(null);
    const [insttAuspcList, setInsttAuspcList] = useState([]);
    const [reprsntPrdctFile, setReprsntPrdctFile] = useState(null);
    const [actTyFileList, setActTyFileList] = useState([]);
    const [insttAuspcFileList, setInsttAuspcFileList] = useState([]);

    const [showPrdctAct, setShowPrdctAct] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);

    const [imageIndex, setImageIndex] = useState(null);

    const [expanded, setExpanded] = useState(false);

    const [insttIndex, setInsttIndex] = useState(0);
    const selectedInstt = insttAuspcList[insttIndex];

    const galleryRef = useRef(null);
    const [galleryEdges, setGalleryEdges] = useState({ prev: false, next: false });

    const [refreshKey, setRefreshKey] = useState(0);

    const updateGalleryEdges = useCallback(() => {
        const el = galleryRef.current;
        if (!el) return;

        const prev = el.scrollLeft > 2;
        const next = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;

        setGalleryEdges(current => {
            if (current.prev === prev && current.next === next) {
                return current;
            }

            return { prev, next };
        });
    }, []);

    useEffect(() => {
        if (!show) {
            setShowPrdctAct(false);
            setImageIndex(null);
        }
    }, [show]);

    useEffect(() => {
        const el = galleryRef.current;
        if (!show || !el) return;
        updateGalleryEdges();
        const observer = new ResizeObserver(updateGalleryEdges);
        observer.observe(el);
        return () => observer.disconnect();
    }, [show, actTyFileList, loading, error, showPrdctAct, imageIndex, updateGalleryEdges]);

    const scrollGallery = direction => {
        const el = galleryRef.current;
        if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
    };

    const insttFileUrl = selectedInstt?.reprsntFileNo
        ? insttAuspcFileList.find(
            item => item.fileNo === selectedInstt.reprsntFileNo
        )?.fileUrl ?? ""
        : "";

    const handlePrevInstt = () => {
        setInsttIndex(prev => Math.max(0, prev - 1));
    };

    const handleNextInstt = () => {
        setInsttIndex(prev => Math.min(Math.max(0, insttAuspcList.length - 1), prev + 1));
    }

    const handleChange = () => {
        setShowPrdctAct(true);
    }

    // 삭제 확인 모달 표시 여부
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    // 삭제 대상 작품활동
    const [selectedDeleteAct, setSelectedDeleteAct] = useState(null);

    // 삭제 처리 중 여부
    const [deleting, setDeleting] = useState(false);

    // 삭제 확인 모달 열기
    const handleDeleteOpen = (item) => {
        setSelectedDeleteAct(item);
        setShowDeleteModal(true);
    }

    // 삭제 확인 모달 닫기
    const handleDeleteClose = () => {
        if (deleting) return;

        setShowDeleteModal(false);
        setSelectedDeleteAct(null);
    }

    // 작품활동 및 파일내역 삭제 처리
    const handleDeleteConfirm = async () => {
        if (!selectedDeleteAct || deleting) return;

        setDeleting(true);

        const prdctActInDto = {
            prdctActNo: selectedDeleteAct.prdctActNo,
            prdctSn: selectedDeleteAct.prdctSn,
            mberNo: selectedDeleteAct.mberNo
        };

        try {
            const response = await api.post("/prdct/act/del", prdctActInDto);
            alert(response.data?.message ?? "작품활동 및 파일내역 삭제 완료");

            // 삭제 성공 시 모달 닫기
            setShowDeleteModal(false);
            setSelectedDeleteAct(null);
        } catch (error) {
            console.error(error.response?.data?.message ?? "작품활동 및 파일내역 삭제 실패");
        } finally {
            setDeleting(false);
            await onSaved?.();

            onHide?.();
        }
    };

    useEffect(() => {
        if(!show || !prdctActNo || prdctSn == null || !mberNo) {
            return;
        }

        const controller = new AbortController();
        const signal = controller.signal;

        setExpanded(false);
        setPrdctAct(null);
        setInsttAuspcList([]);
        setReprsntPrdctFile(null);
        setActTyFileList([]);
        setInsttAuspcFileList([]);

        setLoading(true);
        setError(false);

        setInsttIndex(0);
        setImageIndex(null);
        
        const retrievePrdctActDtls = async () => {
            try {
                const prdctActInDto = {
                    prdctActNo: prdctActNo,
                    prdctSn: prdctSn,
                    mberNo: mberNo
                };

                const [actTyResponse, roleResponse, imageTyResponse, response] = await Promise.all([
                    api.get("/codes/" + ACT_TY, { signal }),
                    api.get("/codes/" + ROLE, { signal }),
                    api.get("/codes/" + IMAGE_TY, { signal }),
                    api.post("/prdct/act/get", prdctActInDto, { signal })
                ]);

                if(signal.aborted) {
                    return;
                }

                const data = response.data?.data;

                setActTyList(actTyResponse.data?.data ?? []);
                setRoleList(roleResponse.data?.data ?? []);
                setImageTyList(imageTyResponse.data?.data ?? []);

                setPrdctAct(data?.prdctActOutDto ?? null);
                setInsttAuspcList(data?.insttAuspcOutDtoList ?? []);
                setReprsntPrdctFile(data?.reprsntPrdctFileDtls ?? null);
                setActTyFileList(data?.actTyFileDtlsList ?? []);
                setInsttAuspcFileList(data?.insttAuspcFileDtlsList ?? []);
            } catch (error) {
                if(signal.aborted) {
                    return;
                }
                console.error(error.response?.data?.message ?? "작품 활동 상세 조회 실패");
                setError(true);
                setActTyList([]);
                setRoleList([]);
                setImageTyList([]);

                setPrdctAct(null);
                setInsttAuspcList([]);
                setReprsntPrdctFile(null);
                setActTyFileList([]);
                setInsttAuspcFileList([]);
            } finally {
                if(!signal.aborted) {
                    setLoading(false);
                }
            }
        };

        retrievePrdctActDtls();

        return () => controller.abort();
    }, [show, prdctActNo, prdctSn, mberNo, refreshKey]);

    return (
        <>
            <Modal show={show && !showPrdctAct && imageIndex === null} onHide={onHide} fullscreen scrollable className="apad-container">
                <Modal.Header className="apad-header">
                    <Button type="button" variant="link" aria-label="뒤로가기" onClick={onHide} className="apad-back-button">
                        <BsChevronLeft />
                    </Button>
                    <Modal.Title className="apad-header-title">
                        작품 활동 상세
                    </Modal.Title>
                    <button
                        type="button"
                        aria-label="작품 활동 상세"
                        className="apad-delete-button"
                        onClick={() => handleDeleteOpen(prdctAct)}
                        disabled={loading || !prdctAct || deleting}
                    >
                        <FiTrash2/>
                    </button>
                </Modal.Header>
                <Modal.Body className="apad-body">
                    {loading && (
                        <div className="apad-empty">조회 중입니다.</div>
                    )}

                    {!loading && error && (
                        <div className="apad-empty">작품 활동 상세 조회에 실패했습니다.</div>
                    )}

                    {!loading && !error && !prdctAct && (
                        <div className="apad-empty">등록된 작품 활동 정보가 없습니다.</div>
                    )}
                    
                    {!loading && !error && prdctAct && (
                        <>
                            <section className="apad-basic-info">
                                <div className="apad-main-image-wrap">
                                    {reprsntPrdctFile?.fileUrl ? (
                                        <Image
                                            src={reprsntPrdctFile.fileUrl ?? ""}
                                            alt={prdctAct.actNm ?? "활동 이미지"}
                                            className="apad-main-image"
                                        />
                                    ) : (
                                        <div className="apad-image-placeholder">
                                            <FiImage />
                                            <span>등록된 이미지 없음</span>
                                        </div>
                                    )}
                                </div>
                                <div className="apad-basic-content">
                                    <span className={`apad-type-badge apad-type-${prdctAct.actTyCode || "99"}`}>
                                        {getCodeNm(actTyList, prdctAct.actTyCode)}
                                    </span>
                                    <h1 className="apad-activity-title">
                                        {prdctAct.actNm}
                                    </h1>
                                    <div className="apad-basic-meta">
                                        <div className="apad-meta-item">
                                            <FiCalendar />
                                            <span>
                                                {formatPeriodWeek(prdctAct.actBgnde, prdctAct.actEndde)}
                                            </span>
                                        </div>
                                        <div className="apad-meta-item">
                                            <FiMapPin />
                                            <span>
                                                {prdctAct.actPlace}
                                            </span>
                                        </div>
                                    </div>
                                    {insttAuspcList.length > 0 && (
                                        <div className="apad-basic-divider" />
                                    )}
                                    <div className="apad-organizer-list">
                                        {[...roleList].sort((a, b) => {
                                            return a.sn - b.sn;
                                        }).map(role => {
                                            const filtered = insttAuspcList.filter(insttAuspc => insttAuspc.roleCode === role.code);
                                            if(filtered.length === 0) {
                                                return null;
                                            }

                                            return (
                                                <div className="apad-organizer-item" key={role.code}>
                                                    <span className="apad-organizer-label">
                                                        {role.codeNm}
                                                    </span>
                                                    <div className="apad-organizer-value">
                                                        {filtered.map(item => (
                                                            <div key={`${item.insttAuspcNo} - ${item.sn}`}>
                                                                {item.insttAuspcNm}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            </section>
                            <section className="apad-section">
                                <h2 className="apad-section-title">
                                    활동 소개
                                </h2>
                                <div
                                    className={
                                        `apad-description ${expanded ? "expanded" : ""}`
                                    }
                                >
                                    {prdctAct.actIntrcn || "등록된 활동 소개가 없습니다."}
                                </div>
                                {prdctAct.actIntrcn && (
                                    <div className="apad-more-wrap">
                                        <button
                                            type="button"
                                            className="apad-more-button"
                                            onClick={() => setExpanded(prev => !prev)}
                                            aria-expanded={expanded}
                                        >
                                            {expanded ? "접기" : "더보기"}
                                            {expanded ? <FiChevronUp /> : <FiChevronDown />}
                                        </button>
                                    </div>
                                )}
                            </section>
                            <section className="apad-section">
                                <div className="apad-section-header">
                                    <h2 className="apad-section-title">
                                        관련 기관 / 주최 내역
                                        {" "}
                                        {`(총 ${insttAuspcList.length}건)`}
                                    </h2>
                                    {insttAuspcList.length > 0 && (
                                        <span className="apad-institution-count">
                                            {insttIndex  + 1} / { insttAuspcList.length }
                                        </span>
                                    )}
                                </div>

                                {selectedInstt ? (
                                    <>
                                        <div className="apad-institution-slider">
                                            <button
                                                type="button"
                                                className="apad-institution-prev-button"
                                                onClick={handlePrevInstt}
                                                disabled={insttIndex === 0}
                                                aria-label="이전 기관"
                                            >
                                                <FiChevronLeft />
                                            </button>
                                            
                                            <div className="apad-institution-item">
                                                <div className="apad-institution-image-wrap">
                                                    {insttFileUrl ? (
                                                        <Image
                                                            src={insttFileUrl}
                                                            alt={selectedInstt.insttAuspcNm}
                                                            className="apad-institution-image"
                                                        />
                                                    ) : (
                                                        <div className="apad-institution-placeholder">
                                                            {selectedInstt.insttAuspcNm}
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="apad-institution-content">
                                                    <div className="apad-institution-heading">
                                                        <span className="apad-institution-badge">
                                                            {getCodeNm(roleList, selectedInstt.roleCode)}
                                                        </span>
                                                        <h3 className="apad-institution-name">
                                                            {selectedInstt.insttAuspcNm}
                                                        </h3>
                                                    </div>
                                                    <div className="apad-institution-meta">
                                                        <div className="apad-meta-item">
                                                            <FiCalendar />
                                                            <span>
                                                                {formatPeriodWeek(selectedInstt.partcptnBgnde, selectedInstt.partcptnEndde)}
                                                            </span>
                                                        </div>
                                                        {selectedInstt.adres && (
                                                            <div className="apad-meta-item">
                                                                <FiMapPin />
                                                                <span>
                                                                    {selectedInstt.adres}
                                                                </span>
                                                            </div>
                                                        )}
                                                        {selectedInstt.telno && (
                                                            <div className="apad-meta-item">
                                                                <FiPhone />
                                                                <a href={`tel:${selectedInstt.telno}`}>
                                                                    {selectedInstt.telno}
                                                                </a>
                                                            </div>
                                                        )}
                                                        {selectedInstt.hmpg && (
                                                            <div className="apad-meta-item">
                                                                <FiLink />
                                                                <a href={getSafeUrl(selectedInstt.hmpg)} target="_blank" rel="noopener noreferrer">
                                                                    {selectedInstt.hmpg}
                                                                </a>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                className="apad-institution-next-button"
                                                onClick={handleNextInstt}
                                                disabled={insttIndex >= insttAuspcList.length - 1}
                                                aria-label="다음 기관"
                                            >
                                                <FiChevronRight />
                                            </button>
                                        </div>
                                        {insttAuspcList.length > 1 && (

                                            <div className="apad-institution-pagination">

                                                {insttAuspcList.map((item, index) => (

                                                    <button
                                                        type="button"
                                                        key={`${item.insttAuspcNo}-${item.sn}`}
                                                        className={
                                                            `apad-institution-dot ${
                                                                insttIndex === index
                                                                    ? "active"
                                                                    : ""
                                                            }`
                                                        }
                                                        onClick={() => setInsttIndex(index)}
                                                        aria-label={`${index + 1}번째 기관 보기`}
                                                        aria-current={
                                                            insttIndex === index
                                                                ? "true"
                                                                : undefined
                                                        }
                                                    />

                                                ))}

                                            </div>

                                        )}
                                    </>
                                ) : (
                                    <div className="apad-empty">
                                        
                                        등록된 관련 기관이 없습니다.
                                    </div>
                                )}
                            </section>
                            <section className="apad-section apad-image-section">
                                <div className="apad-section-header">
                                    <h2 className="apad-section-title">
                                        활동 이미지
                                        {" "}
                                        {`(총 ${actTyFileList.length}장)`}
                                    </h2>
                                    {actTyFileList.length > 0 && (
                                        <button
                                            type="button"
                                            className="apad-view-all"
                                            onClick={() => setImageIndex(0)}
                                        >
                                            전체보기
                                            <FiChevronRight />
                                        </button>
                                    )}
                                </div>
                                {actTyFileList.length > 0 ? (
                                    <div className="apad-gallery-wrap">
                                        <div className="apad-gallery-list" ref={galleryRef} onScroll={updateGalleryEdges}>
                                            {actTyFileList.map((actTyFile, index) => (
                                                <button type="button" className="apad-gallery-item"
                                                    key={`${actTyFile.fileNo} - ${actTyFile.sn}`}
                                                    onClick={() => setImageIndex(index)}
                                                    aria-label={`${index + 1}번째 활동 이미지 보기`}
                                                >
                                                    {actTyFile.fileUrl ? (
                                                        <Image
                                                            src={actTyFile.fileUrl}
                                                            alt={getCodeNm(imageTyList, actTyFile.imageTyCode)}
                                                            className="apad-gallery-image"
                                                            loading="lazy"
                                                        />
                                                    ) : (
                                                        <div className="apad-image-placeholder">
                                                            <FiImage />
                                                        </div>
                                                    )}
                                                    {actTyFile.imageTyCode && (
                                                        <span className="apad-gallery-badge">
                                                            {getCodeNm(imageTyList, actTyFile.imageTyCode)}
                                                        </span>
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                        {galleryEdges.prev && <button type="button" className="apad-gallery-prev" onClick={() => scrollGallery(-1)} aria-label="이전 활동 이미지"><FiChevronLeft /></button>}
                                        {galleryEdges.next && <button type="button" className="apad-gallery-next" onClick={() => scrollGallery(1)} aria-label="다음 활동 이미지"><FiChevronRight /></button>}
                                    </div>
                                ) : (
                                    <div className="apad-empty">
                                        등록된 활동 이미지가 없습니다.
                                    </div>
                                )}
                            </section>
                            <div className="apad-notice">
                                <FiInfo />
                                <span>
                                    본 정보는 작가가 등록한 활동 내용입니다.
                                </span>
                            </div>
                        </>
                    )}
                </Modal.Body>
                <Modal.Footer className="apad-footer">
                    <Button
                        type="button"
                        className="apad-close-button"
                        variant="outline-primary"
                        onClick={onHide}
                    >
                        닫기
                    </Button>
                    <Button
                        type="button"
                        className="apad-modify-button"
                        onClick={handleChange}
                        disabled={loading || error || !prdctAct}
                    >
                        수정하러 가기
                    </Button>
                </Modal.Footer>
            </Modal>
            {show && showPrdctAct && <ArtistPrdctActRegister
                prdctActNo={prdctActNo}
                prdctSn={prdctSn}
                mberNo={mberNo}
                show={showPrdctAct}
                onHide={()=>{setShowPrdctAct(false);
                            setRefreshKey(prev => prev + 1);}
                        }
            />}
            <Modal show={show && imageIndex !== null} onHide={() => setImageIndex(null)} fullscreen scrollable className="apad-image-modal">
                <Modal.Header closeButton closeVariant="white"><Modal.Title>활동 이미지 {imageIndex !== null ? imageIndex + 1 : 0} / {actTyFileList.length}</Modal.Title></Modal.Header>
                <Modal.Body>
                    <div className="apad-preview-stage">
                        <button type="button" className="apad-preview-prev" disabled={imageIndex === null || imageIndex === 0} onClick={() => setImageIndex(i => Math.max(0, i - 1))} aria-label="이전 이미지"><FiChevronLeft /></button>
                        {actTyFileList[imageIndex]?.fileUrl ? <Image className="apad-preview-image" src={actTyFileList[imageIndex].fileUrl} alt={getCodeNm(imageTyList, actTyFileList[imageIndex].imageTyCode) || "활동 이미지"} /> : <FiImage size={48} />}
                        <button type="button" className="apad-preview-next" disabled={imageIndex === null || imageIndex >= actTyFileList.length - 1} onClick={() => setImageIndex(i => Math.min(actTyFileList.length - 1, i + 1))} aria-label="다음 이미지"><FiChevronRight /></button>
                    </div>
                    <div className="apad-preview-thumbnails">
                        {actTyFileList.map((item, index) => <button type="button" key={`${item.fileNo}-${item.sn}`} className={index === imageIndex ? "active" : ""} onClick={() => setImageIndex(index)} aria-label={`${index + 1}번째 이미지`} aria-current={index === imageIndex ? "true" : undefined}>{item.fileUrl ? <Image src={item.fileUrl} alt="" /> : <FiImage />}</button>)}
                    </div>
                </Modal.Body>
            </Modal>
            <Modal
                show={showDeleteModal}
                onHide={handleDeleteClose}
                centered
                backdrop={deleting ? "static" : true}
                keyboard={!deleting}
                className="prdct-act-delete-modal"
            >
                <Modal.Body>
                    <button
                        type="button"
                        className="delete-modal-close"
                        onClick={handleDeleteClose}
                        disabled={deleting}
                        aria-label="닫기"
                    >
                        <FiX size={24} />
                    </button>
                    {/* 경고 아이콘 */}
                    <div className="delete-modal-icon">
                        <FiAlertCircle size={42}/>
                    </div>

                    <h2 className="delete-modal-title">
                        작품활동 삭제
                    </h2>

                    <div className="delete-modal-message">
                        <strong>'{selectedDeleteAct?.actNm}'</strong>
                        을(를) 삭제하시겠습니까?
                    </div>

                    <div className="delete-modal-actions">
                        <Button
                            className="delete-modal-cancel-btn"
                            onClick={handleDeleteClose}
                            disabled={deleting}
                        >
                            취소
                        </Button>

                        <Button
                            className="delete-modal-confirm-btn"
                            onClick={handleDeleteConfirm}
                            disabled={deleting}
                        >
                            {deleting ? "삭제 중..." : "삭제하기"}
                        </Button>
                    </div>
                </Modal.Body>
            </Modal>
        </>
    );
}