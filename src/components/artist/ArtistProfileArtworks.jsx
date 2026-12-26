import { Alert, Button, Card, Container, Image, Modal } from "react-bootstrap";
import { FiAlertCircle, FiInfo, FiTrash2, FiX } from "react-icons/fi";

import ArtistPrdctRegister from "./ArtistPrdctRegister";
import { useEffect, useRef, useState } from "react";
import api from "../../api/api";
import "./ArtistProfileArtworks.css";
import { getCodeNm } from "../../utils/commonUtils";

const UNIT = "UNIT";

export default function ArtistProfileArtworks({onPrev, onNext}) {

    const [selectedPrdctListNo, setSelectedPrdctListNo] = useState("");
    const [selectedPrdctNo, setSelectedPrdctNo] = useState("");
    const [selectedMberNo, setSelectedMberNo] = useState("");

    const [showPrdct, setShowPrdct] = useState(false);

    // const unit = useRef("UNIT");
    const [unitList, setUnitList] = useState([]);

    const [prdctListList, setPrdctListList] = useState([]);
    const [fileDtlsList, setFileDtlsList] = useState([]);
    const prdctRegMaxCnt = useRef(0);
    const prdctRegMaxReprsntCount = useRef(0);

    const [message, setMessage] = useState("");

    const [dragIndex, setDragIndex] = useState(null);
    const [dragOverIndex, setDragOverIndex] = useState(null);

    const handleNext = () => {
        onNext();
    };

    const handlePrev = () => {
        onPrev();
    };

    const prdctAdit = () => {
        setSelectedPrdctListNo("");
        setSelectedPrdctNo("");
        setSelectedMberNo("");
        setShowPrdct(true);
    };

    // 삭제 대상 작품
    const [selectedDeleteAct, setSelectedDeleteAct] = useState(null);

    // 삭제 확인 모달 표시 여부
    const [showDeleteModal, setShowDeleteModal] = useState(false);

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

    // 작품목록 및 파일내역 삭제 처리
    const handleDeleteConfirm = async () => {
        if (!selectedDeleteAct || deleting) return;

        setDeleting(true);

        const prdctListInDto = {
            prdctListNo: selectedDeleteAct.prdctListNo,
            prdctNo: selectedDeleteAct.prdctNo,
            mberNo: selectedDeleteAct.mberNo
        };

        try {
            const response = await api.post("/prdct/list/del", prdctListInDto);
            alert(response.data?.message ?? "작품목록 및 파일내역 삭제 완료");

            // 삭제 성공 시 모달 닫기
            setShowDeleteModal(false);
            setSelectedDeleteAct(null);

            getListPrdctListEtc();
        } catch (error) {
            console.error(error.response?.data?.message ?? "작품목록 및 파일내역 삭제 실패");
        } finally {
            setDeleting(false);
        }
    };

    const handleDragStart = (e, index) => {
        setDragIndex(index);
        setDragOverIndex(index);

        e.dataTransfer.effectAllowed = "move";
    };

    const handleDragOver = (e, index) => {
        e.preventDefault();

        e.dataTransfer.dropEffect = "move";

        setDragOverIndex(index);
    };

    const handleDrop = (e, dropIndex) => {
        e.preventDefault();

        if (
            dragIndex === null ||
            dragIndex === dropIndex
        ) {
            setDragIndex(null);
            setDragOverIndex(null);
            return;
        }

        setPrdctListList((prev) => {
            const newList = [...prev];

            const [movedItem] = newList.splice(
                dragIndex,
                1
            );

            newList.splice(
                dropIndex,
                0,
                movedItem
            );

            return newList.map(
                (item, index) => ({
                    ...item,
                    sortOrdr: index + 1
                })
            );
        });

        setDragIndex(null);
        setDragOverIndex(null);
    };

    const handleDragEnd = () => {
        setDragIndex(null);
        setDragOverIndex(null);
    };

    const handleChangeReprsnAt = async (item) => {
        const prdctListInDto = {
            prdctListNo: item.prdctListNo,
            prdctNo: item.prdctNo,
            mberNo: item.mberNo,
            reprsntAt: item.reprsntAt === "Y" ? "N" : "Y"
        };

        try {
            const response = await api.post("/prdct/list/chgreprsnt", prdctListInDto);
            if(!response.data?.data) {
                setMessage({type: "danger", text: response.data?.message ?? "선택할 수 있는 대표 작품 최대"});
            }
        } catch (error) {
            console.error(error.response?.data?.message ?? "대표 작품 변경 실패");
            setMessage({type: "danger", text: error.response?.data?.message ?? "대표 작품 변경 실패"});
        } finally {
            getListPrdctListEtc();
        }
    }

    const getListPrdctListEtc = async () => {
        try {
            const [unitResponse, prdctListResponse] = await Promise.all([
                api.get("/codes/" + UNIT),
                api.get("/prdct/list/list")
            ]);

            setPrdctListList(prdctListResponse.data?.data?.prdctListOutDtoList ?? []);
            setFileDtlsList(prdctListResponse.data?.data?.fileDtlsOutDtoList ?? []);
            setUnitList(unitResponse.data?.data ?? []);

            prdctRegMaxCnt.current = prdctListResponse.data?.data?.prdctRegMaxCnt ?? 0;
            prdctRegMaxReprsntCount.current = prdctListResponse.data?.data?.prdctRegMaxReprsntCount ?? 0;
        } catch (error) {
            console.error(error?.response?.data?.message ?? "작품목록조회 실패");
            setPrdctListList([]);
            setFileDtlsList([]);
            setUnitList([]);

            prdctRegMaxCnt.current = 0;
            prdctRegMaxReprsntCount.current = 0;
        }
    };

    useEffect(() => {
        getListPrdctListEtc();
    }, []);

    return (
        <div className="profile-artworks-page">
            <Container className="profile-artworks-container">
                <div className="artworks-title-area">
                    <h1>작품 목록</h1>
                    <p>프로필에 노출할 작품을 추가하고 순서를 설정해주세요.</p>
                    <p>드래그하여 순서를 변경할 수 있습니다.</p>
                </div>
                <div className="artworks-guide">
                    <FiInfo/>
                    <strong>
                        대표 작품은 최대 {prdctRegMaxReprsntCount.current}개까지 선택할 수 있습니다.
                    </strong>
                </div>
                <section className="artworks-section">
                    <div className="artworks-section-inner">
                        {prdctListList.length === 0 ? (
                            <div className="artworks-empty">
                                <FiAlertCircle size={36} />
                                <p>
                                    등록된 작품이 없습니다.
                                </p>
                                <span>
                                    새로운 작품을 등록해보세요.
                                </span>
                            </div>
                        ) : (
                            <div className="artworks-list">
                                {prdctListList.map((item, index) => (
                                    <Card
                                        key={`${item.prdctListNo}-${item.prdctNo}`}
                                        className={`
                                            artwork-card
                                            ${dragIndex === index ? "dragging" : ""}
                                            ${
                                                dragOverIndex === index &&
                                                dragIndex !== index
                                                    ? "drag-over"
                                                    : ""
                                            }
                                        `}
                                        draggable
                                        onDragStart={(e) =>
                                            handleDragStart(e, index)
                                        }
                                        onDragOver={(e) =>
                                            handleDragOver(e, index)
                                        }
                                        onDrop={(e) =>
                                            handleDrop(e, index)
                                        }
                                        onDragEnd={handleDragEnd}
                                    >
                                        <div className="artwork-image-area">
                                            {fileDtlsList.find((fileDtls) => fileDtls.fileNo === item.prdctFileNo)?.fileUrl ? (
                                                <Image
                                                    src={fileDtlsList.find((fileDtls) => fileDtls.fileNo === item.prdctFileNo)?.fileUrl}
                                                    className="artwork-image"
                                                    alt={item.sj}
                                                    draggable={false}
                                                />
                                                ) : (
                                                    <div className="artwork-no-image">
                                                        이미지 없음
                                                    </div>
                                                )
                                            }
                                        </div>
                                        <div className="artwork-info">
                                            <div className="artwork-name">
                                                {item.sj}
                                            </div>
                                            <div>
                                                {item.mnfctYear}
                                            </div>
                                            <div>
                                                {item.mnfctTechnic}
                                            </div>
                                            <div>
                                                {item.mgBegin} x {item.mgEnd} {getCodeNm(unitList, item.unitCode)}
                                            </div>
                                        </div>
                                        <div className="artwork-representative">
                                            <Button
                                                type="button"
                                                draggable={false}
                                                onMouseDown={(e) =>
                                                    e.stopPropagation()
                                                }
                                                className={
                                                        item.reprsntAt
                                                        === "Y"
                                                            ? "representative-btn active"
                                                            : "representative-btn"
                                                }
                                                onClick={() => handleChangeReprsnAt(item)}
                                            >
                                                {item.reprsntAt === "Y" ? "대표 작품" : "대표로 설정"}
                                            </Button>
                                            <Button
                                                type="button"
                                                className="artwork-delete"
                                                draggable={false}
                                                onMouseDown={(e) =>
                                                    e.stopPropagation()
                                                }
                                                onClick={() => handleDeleteOpen(item)}
                                            >
                                                <FiTrash2 />
                                            </Button>
                                        </div>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </div>
                </section>
                <Button type="button" variant="outline-primary" className="artwork-add-button" onClick={prdctAdit} disabled={prdctRegMaxCnt.current > 0 && prdctListList.length >= prdctRegMaxCnt.current}><span className="plus">+</span>작품 추가</Button>
                <p className="artwork-max-text">최대 {prdctRegMaxCnt.current}까지 등록할 수 있습니다.</p>
                {message.text&&<Alert variant={message.type} className="mt-4 mb-0 py-2 text-center">{message.text}</Alert>}
                <div className="bottom-button-area">
                    <Button variant="outline-secondary" className="prev-button" onClick={handlePrev}>
                        이전
                    </Button>

                    <Button className="next-button" onClick={handleNext}>
                        다음
                    </Button>
                </div>

                {showPrdct && <ArtistPrdctRegister
                    prdctListNo={selectedPrdctListNo}
                    prdctNo={selectedPrdctNo}
                    mberNo={selectedMberNo}
                    show={showPrdct}
                    onHide={() => setShowPrdct(false)}
                    onSaved={getListPrdctListEtc}
                />}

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
                                작품목록 삭제
                            </h2>

                            <div className="delete-modal-message">
                                <strong>'{selectedDeleteAct?.sj}'</strong>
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
            </Container>
        </div>
    );
}