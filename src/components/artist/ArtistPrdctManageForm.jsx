import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, Container, Dropdown, Image, Modal } from "react-bootstrap";
import { FiAlertCircle, FiChevronsDown, FiEye, FiHeart, FiPlus, FiTrash2, FiX } from "react-icons/fi";
import ArtistPrdctRegister from "./ArtistPrdctRegister";
import api from "../../api/api";
import "./ArtistPrdctManageForm.css";

const statusMap = {
    Y: {
        name: "공개중",
        className: "apm-status-open"
    },
    N: {
        name: "미공개중",
        className: "apm-status-sale"
    }
};

export default function ArtistPrdctManageForm() {
    /********************************************************
     * 변수 선언
     ********************************************************/
    /**
     * 공통코드 및 공통코드 데이터 셋
     */
    const ctgry = useRef("CTGRY");
    const [ctgryList, setCtgryList] = useState([]);
    
    const [showPrdct, setShowPrdct] = useState(false);

    const [selectedPrdctListNo, setSelectedPrdctListNo] = useState("");
    const [selectedPrdctNo, setSelectedPrdctNo] = useState("");
    const [selectedMberNo, setSelectedMberNo] = useState("");

    const [prdctListList, setPrdctListList] = useState([]);
    const [fileDtlsList, setFileDtlsList] = useState([]);
    const [flwwCoList, setFlwwCoList] = useState([]);
    const [likeCoList, setLikeCoList] = useState([]);

    const prdctRegMaxCnt = useRef(0);

    // 삭제 확인 모달 표시 여부
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    // 삭제 대상 작품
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

    const [sortOrder, setSortOrder] = useState("latest");

    const prdctAdit = () => {
        setSelectedPrdctListNo("");
        setSelectedPrdctNo("");
        setSelectedMberNo("");
        setShowPrdct(true);
    };

    const prdctChange = (prdctListNo, prdctNo, mberNo) => {
        setSelectedPrdctListNo(prdctListNo);
        setSelectedPrdctNo(prdctNo);
        setSelectedMberNo(mberNo);
        setShowPrdct(true);
    };

    const getListPrdctListEtc = async () => {
        try {
            const [ctgryResponse, prdctListResponse] = await Promise.all([
                api.get("/codes/" + ctgry.current),
                api.get("/prdct/list/list")
            ]);

            setCtgryList(ctgryResponse.data?.data ?? []);
            setPrdctListList(prdctListResponse.data?.data?.prdctListOutDtoList ?? []);
            setFileDtlsList(prdctListResponse.data?.data?.fileDtlsOutDtoList ?? []);
            setFlwwCoList(prdctListResponse.data?.data?.flwwCoList ?? []);
            setLikeCoList(prdctListResponse.data?.data?.likeCoList ?? []);

            prdctRegMaxCnt.current = prdctListResponse.data?.data?.prdctRegMaxCnt ?? 0;

        } catch (error) {
            console.error(error?.response?.data?.message ?? "작품목록조회 실패");
            setCtgryList([]);
            setPrdctListList([]);
            setFileDtlsList([]);
            setFlwwCoList([]);
            setLikeCoList([]);

            prdctRegMaxCnt.current = 0;
        }
    };

    useEffect(() => {
        getListPrdctListEtc();
    }, []);

    const sortedPrdctListEtc = useMemo(() => {
        return [...prdctListList].sort((a, b) => {
            const aTime = new Date(a.registDt).getTime();
            const bTime = new Date(b.registDt).getTime();

            return sortOrder === "latest"
                ? bTime - aTime
                : aTime - bTime;
        });
        
    }, [prdctListList, sortOrder]);

    return (
        <div className="apm-wrapper">
            <Container fluid className="apm-container">
                <div className="apm-header">
                    <h1 className="apm-title">작품 관리</h1>
                    <p className="apm-description">
                        등록한 작품을 관리하고 새로운 작품을 등록해보세요.
                        최대 {prdctRegMaxCnt.current}까지 등록할 수 있습니다.
                    </p>
                    <div className="apm-register-area">
                        <div>
                            <Button
                                className="apm-register-btn"
                                onClick={prdctAdit}
                                disabled={prdctRegMaxCnt.current > 0 && prdctListList.length >= prdctRegMaxCnt.current}
                            >
                                <FiPlus size={22}/>
                                <span>작품 등록</span>
                            </Button>
                        </div>
                    </div>
                </div>
                <div className="apm-content">
                    <div className="apm-toolbar">
                        <div className="apm-total-count">
                            <span>
                                전체 {sortedPrdctListEtc.length}건
                            </span>
                        </div>
                        <Dropdown align="end">
                            <Dropdown.Toggle
                                as="button"
                                type="button"
                                className="apm-sort-toggle"
                            >
                                {sortOrder === "latest" ? "최신순": "오래된순"}
                                <FiChevronsDown size={17}/>
                            </Dropdown.Toggle>
                            <Dropdown.Menu
                                className="apm-sort-menu"
                            >
                                <Dropdown.Item
                                    active={sortOrder === "latest"}
                                    onClick={() => setSortOrder("latest")}
                                >
                                    최신순
                                </Dropdown.Item>
                                <Dropdown.Item
                                    active={sortOrder === "oldest"}
                                    onClick={() => setSortOrder("oldest")}
                                >
                                    오래된순
                                </Dropdown.Item>
                            </Dropdown.Menu>
                        </Dropdown>
                    </div>
                </div>
                <section className="apm-scroll-section">
                    <div className="apm-prdct-list">
                        {sortedPrdctListEtc.length === 0 ? (
                            <div className="apm-empty">
                                <FiAlertCircle size={36} />
                                <p>
                                    등록된 작품이 없습니다.
                                </p>
                                <span>
                                    새로운 작품을 등록해보세요.
                                </span>
                            </div>
                        ) : (
                            <>
                                {sortedPrdctListEtc.map((item, index) => (
                                    <Card
                                        key={`${item.prdctListNo}-${item.prdctNo}`}
                                        className="apm-prdct-card"
                                    >
                                        <div className="apm-image-area">
                                            {fileDtlsList.find((fileDtls) => fileDtls.fileNo === item.prdctFileNo)?.fileUrl ? (
                                                <Image
                                                    src={fileDtlsList.find((fileDtls) => fileDtls.fileNo === item.prdctFileNo)?.fileUrl}
                                                    className="apm-prdct-image"
                                                />
                                                ) : (
                                                    <div>
                                                        이미지 없음
                                                    </div>
                                                )
                                            }
                                        </div>
                                        <div className="apm-prdct-info">
                                            <div className="apm-status-area">
                                                <span className={`apm-status-badge ${statusMap[item.othbcAt].className}`}>
                                                    {statusMap[item.othbcAt].name}
                                                </span>
                                            </div>
                                            <div className="apm-prdct-name">
                                                {item.sj}
                                            </div>
                                            <div className="apm-prdct-meta">
                                                {item.mnfctYear}<span> * </span>{ctgryList.find((ctgry) => ctgry.code === item.ctgryCode)?.codeNm} {item.mnfctTechnic && (<span> * </span>)} {item.mnfctTechnic}
                                            </div>
                                            <div className="apm-prdct-footer">
                                                <div className="apm-stat-area">
                                                    <div className="apm-stat-item">
                                                        <FiEye size={17}/>
                                                        <span>
                                                            {flwwCoList.map((flww, idx) => {
                                                                if(index === idx) return flww;
                                                            })}
                                                        </span>
                                                    </div>
                                                    <span className="apm-stat-divider" />
                                                    <div className="apm-stat-item">
                                                        <FiHeart size={17}/>
                                                        <span>
                                                            {likeCoList.map((like, idx) => {
                                                                if(index === idx) return like;
                                                            })}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="apm-action-area">
                                                    <Button
                                                        variant="outline-secondary"
                                                        className="apm-modify-btn"
                                                        onClick={() => prdctChange(item.prdctListNo, item.prdctNo, item.mberNo)}
                                                    >
                                                        수정
                                                    </Button>

                                                    <Button
                                                        variant="outline-danger"
                                                        className="apm-delete-btn"
                                                        onClick={() => handleDeleteOpen(item)}
                                                    >
                                                        <FiTrash2 size={15} />
                                                        삭제
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </Card>
                                ))}
                            </>
                        )}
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
                </section>
            </Container>
        </div>
    );
}