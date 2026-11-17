import { Button, Card, Container, Dropdown, Image, Modal } from "react-bootstrap";
import "./ArtistPrdctActManageForm.css";
import { FiChevronDown, FiPlus, FiTrash2, FiX, FiAlertCircle} from "react-icons/fi";
import { useEffect, useMemo, useRef, useState } from "react";
import ArtistPrdctActRegister from "./ArtistPrdctActRegister";
import api from "../../api/api";
import {formatWeekDay} from "../../utils/dateUtils";

export default function ArtistPrdctActManageForm () {
    /********************************************************
     * 변수 선언
     ********************************************************/
    /**
     * 공통코드 및 공통코드 데이터 셋
     */
    const actTy = useRef("ACT_TY");
    const [actTyList, setActTyList] = useState([]);

    const [prdctActList, setPrdctActList] = useState([]);
    const [fileDtlsList, setFileDtlsList] = useState([]);
    const [showPrdctAct, setShowPrdctAct] = useState(false);

    const [selectedPrdctActNo, setSelectedPrdctActNo] = useState("");
    const [selectedPrdctSn, setSelectedPrdctSn] = useState(0);
    const [selectedMberNo, setSelectedMberNo] = useState("");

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

            prdctActEtcList();
        } catch (error) {
            console.error(error.response?.data?.message ?? "작품활동 및 파일내역 삭제 실패");
        } finally {
            setDeleting(false);
        }
    };

    const [sortOrder, setSortOrder] = useState("latest");

    const prdctActAdit = () => {
        setSelectedPrdctActNo("");
        setSelectedPrdctSn(0);
        setSelectedMberNo("");
        setShowPrdctAct(true);
    }

    const prdctActChange = (prdctActNo, prdctSn, mberNo) => {
        setSelectedPrdctActNo(prdctActNo);
        setSelectedPrdctSn(prdctSn);
        setSelectedMberNo(mberNo);
        setShowPrdctAct(true);
    }

    const prdctActEtcList = async () => {
        try {
            const [actTyResponse, prdctActResponse] = await Promise.all([
                api.get("/codes/" + actTy.current),
                api.get("/prdct/act/list")
            ]);

            setActTyList(actTyResponse.data?.data ?? []);
            setPrdctActList(prdctActResponse.data?.data?.prdctActOutDtoList ?? []);
            setFileDtlsList(prdctActResponse.data?.data?.fileDtlsOutDtoList ?? []);
        } catch (error) {
            console.log(error?.response?.data?.message ?? "작품활동 조회 실패");

            setActTyList([]);
            setPrdctActList([]);
            setFileDtlsList([]);
        }
    };

    useEffect(() => {
        prdctActEtcList();
    }, []);

    // 전체 건수 및 정렬
    const sortedPrdctActList = useMemo(() => {
        return [...prdctActList].sort((a, b) => {
            const aTime = new Date(a.actBgnde).getTime();
            const bTime = new Date(b.actBgnde).getTime();

            return sortOrder === "latest"
                ? bTime - aTime
                : aTime - bTime;
        });
    }, [prdctActList, sortOrder]);

    return (
        <div className="activity-manage-page">
            <Container>
                <div className="activity-page-header">
                    <h1>작품활동 관리</h1>
                </div>
                <div className="activity-page-content">
                    <div className="activity-register-area">
                        <Button className="activity-register-btn" onClick={prdctActAdit}>
                            <FiPlus size={22} />
                            <span>작품활동 등록</span>
                        </Button>
                    </div>
                </div>
                <div className="activity-list-toolbar">
                    <span className="activity-total">
                        전체 {sortedPrdctActList.length}건
                    </span>
                    <Dropdown align="end">
                        <Dropdown.Toggle
                            as="button"
                            type="button"
                            className="activity-sort-btn"
                        >
                            {sortOrder === "latest" ? "최신순": "오래된순"}
                            <FiChevronDown size={17} />
                        </Dropdown.Toggle>

                        <Dropdown.Menu>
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
                <section className="activity-list">
                    {sortedPrdctActList.length === 0 ? (
                        <div className="activity-empty">
                            등록된 작품활동이 없습니다.
                        </div>
                    ) : (
                        <>
                            {sortedPrdctActList.map(item => (
                                
                                <Card key={`${item.prdctActNo}-${item.prdctSn}`}>
                                    <div className="activity-card-inner">
                                        {/* 작품활동 대표 이미지 */}
                                        <div className="activity-image-wrap">
                                            {fileDtlsList.find(
                                                (fileDtls) =>
                                                    fileDtls.fileNo === item.reprsntPrdctFileNo
                                            )?.fileUrl ? (
                                                <Image
                                                    className="activity-image"
                                                    src={
                                                        fileDtlsList.find(
                                                            (fileDtls) =>
                                                                fileDtls.fileNo ===
                                                                item.reprsntPrdctFileNo
                                                        )?.fileUrl
                                                    }
                                                    alt={item.actNm}
                                                />
                                            ) : (
                                                <div className="activity-image-empty">
                                                    이미지 없음
                                                </div>
                                            )}
                                        </div>

                                        {/* 작품활동 정보 */}
                                        <div className="activity-info">
                                            <span
                                                className={
                                                    "activity-type " +
                                                    `activity-type-${item.actTyCode}`
                                                }
                                            >
                                                {actTyList.find(
                                                    (actTy) => actTy.code === item.actTyCode
                                                )?.codeNm ?? item.actTyCode}
                                            </span>

                                            <h2 className="activity-title">
                                                {item.actNm}
                                            </h2>

                                            <div className="activity-date">
                                                {formatWeekDay(item.actBgnde)}
                                                <span>~</span>
                                                {formatWeekDay(item.actEndde)}
                                            </div>

                                            <div className="activity-place">
                                                {item.actPlace}
                                            </div>
                                        </div>

                                        {/* 수정 / 삭제 버튼 */}
                                        <div className="activity-card-actions">
                                            <Button
                                                variant="outline-secondary"
                                                className="activity-edit-btn"
                                                onClick={() =>
                                                    prdctActChange(
                                                        item.prdctActNo,
                                                        item.prdctSn,
                                                        item.mberNo
                                                    )
                                                }
                                            >
                                                수정
                                            </Button>

                                            <Button
                                                variant="outline-danger"
                                                className="activity-delete-btn"
                                                onClick={() => handleDeleteOpen(item)}
                                            >
                                                <FiTrash2 size={15} />
                                                삭제
                                            </Button>
                                        </div>
                                    </div>
                                </Card>

                            ))}
                            
                        </>
                    )}
                    
                    {showPrdctAct && <ArtistPrdctActRegister
                        prdctActNo={selectedPrdctActNo}
                        prdctSn={selectedPrdctSn}
                        mberNo={selectedMberNo}
                        show={showPrdctAct}
                        onHide={()=>{setShowPrdctAct(false)}}
                        onSaved={prdctActEtcList}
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
                </section>
            </Container>
        </div>
    );
}