import { Button, Container, Modal } from "react-bootstrap";
// import "./ArtistApplForm.css";
import { useEffect, useRef, useState } from "react";
import api from "../../api/api";
import "react-datepicker/dist/react-datepicker.css";
import ArtistReprsntSection from "./common/ArtistReprsntSection";
import SectionTitle from "../common/SectionTitle";
import {validateImageFile} from "../../utils/fileUtils";
import ArtistPrdctActRegister from "./ArtistPrdctActRegister";
import "./ArtistProfileDescription.css";
import { FiAlertCircle, FiX } from "react-icons/fi";

export default function ArtistProfileDescription({onPrev, onNext}) {
    /********************************************************
     * 변수 선언
     ********************************************************/
    /**
     * 공통코드 및 공통코드 데이터 셋
     */
    const actTy = useRef("ACT_TY");
    const [actTyList, setActTyList] = useState([]);

    const [prdctActList, setPrdctActList] = useState([]);

    const [reprsntPrdctImageFile, setReprsntPrdctImageFile] = useState(null); // 기존 대표작품 파일 DTO
    const [reprsntPrdctImageNo, setReprsntPrdctImageNo] = useState(null); //서버에 이미 저장된 기존 파일 정보
    const [reprsntPrdctFileNo, setReprsntPrdctFileNo] = useState(null); //사용자가 이번에 새로 선택한 File 객체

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

            fetchActivityTypeList();
        } catch (error) {
            console.error(error.response?.data?.message ?? "작품활동 및 파일내역 삭제 실패");
        } finally {
            setDeleting(false);
        }
    };

    const [formData, setFormData] = useState({
        nm: "",
        actCode: "",
        actArea: "",
        telno: "",
        selfIntrcn: "",
        prdctNm: "",
        mnfctYear: "",
        prdctDc: ""
    });

    const fetchActivityTypeList = async () => {
        try {
            const [writrResponse, actTyResponse, prdctActResponse] = await Promise.all([
                api.get("/artist/get"),
                api.get("/codes/" + actTy.current),
                api.get("/prdct/act/list")
            ]);

            const responseData = writrResponse.data.data;
            if(responseData) {
                const writrInfo = responseData.writrInfoOutDto ?? {};

                // null/undefined가 Form.Control value나 .length에 들어가지 않도록 문자열로 보정한다.
                setFormData({
                    nm: writrInfo.nm ?? "",
                    actCode: writrInfo.actCode ?? "",
                    actArea: writrInfo.actArea ?? "",
                    telno: writrInfo.telno ?? "",
                    selfIntrcn: writrInfo.selfIntrcn ?? "",
                    prdctNm: writrInfo.prdctNm ?? "",
                    mnfctYear: writrInfo.mnfctYear ?? "",
                    prdctDc: writrInfo.prdctDc ?? ""
                });
            
                setReprsntPrdctImageFile(responseData.reprsntPrdctFileDtlsOutDto ?? null);

                // 재조회 직후에는 사용자가 새로 선택한 파일이 없다.
                setReprsntPrdctFileNo(null);
                setReprsntPrdctImageNo(responseData?.reprsntPrdctFileDtlsOutDto.fileUrl ?? ""); //예) api/file/파일번호/순서

                setActTyList(actTyResponse.data?.data ?? []);
                setPrdctActList(prdctActResponse.data?.data?.prdctActOutDtoList ?? []);
            }
        } catch (error) {
            console.error(error);

            setReprsntPrdctImageFile(null);
            setReprsntPrdctFileNo(null);
            setReprsntPrdctImageNo("");
            setActTyList([]);
            setPrdctActList([]);
        }
    };

    const reprsntPrdctChange = async () => {
        if (!reprsntPrdctImageFile && !reprsntPrdctFileNo) {
            alert("대표 작품을 등록하지 않았습니다. 확인하세요.");
            return;
        }

        const writrInfoInDto = {
            prdctNm: formData.prdctNm,
            mnfctYear: formData.mnfctYear,
            prdctDc: formData.prdctDc,
            reprsntPrdctFileNo: reprsntPrdctImageFile?.fileNo ?? ""
        };

        const requestData = new FormData();

        /**
         * 작가 등록 정보
         * 기본 정보, 경력 정보, URL 정보
         */
        requestData.append("writrInfoInDto",
            new Blob(
                [JSON.stringify(writrInfoInDto)],
                {
                    type: "application/json",
                }
            )
        );

        /*
         * 새 파일을 선택한 경우에만 multipart에 첨부한다.
         * 새 파일이 없으면 백엔드는 기존 파일을 유지한다.
         */
        if (reprsntPrdctFileNo) {
            requestData.append("reprsntPrdctFile", reprsntPrdctFileNo);
        }

        try {
            const response = await api.post("/artist/profile/prdct/change", requestData);
            console.log(response.data?.message ?? "대표 작품 변경 성공");
            return true;
        } catch (error) {
            alert(error.response?.data?.message ?? "대표 작품 변경 실패");
            return false;
        }
    };

    /* mount 할때마다 호출 */
    useEffect(() => {
        fetchActivityTypeList();
    }, []);

    //대표 작품 파일 
    const handleReprsntPrdctFileNo = (e) => {
        const file = e.target.files?.[0];
        if(!file) return;

        if(!validateImageFile(file)) {
            e.target.value = "";
            return;
        }

        setReprsntPrdctFileNo(file);
    };

    //작가 정보 변경 사항 반영
    const handleChange = (e) => {
        const {name, value} = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: name === "mnfctYear" ? value.substring(0, 4) : value,
        }));
    };

    const addPrdctAct = () => {
        setSelectedPrdctActNo("");
        setSelectedPrdctSn(0);
        setSelectedMberNo("");
        setShowPrdctAct(true);
    };

    const handleNext = () => {
        if(!reprsntPrdctChange()) {
            return;
        }

        onNext();
    };

    const handlePrev = () => {
        onPrev();
    };

    return (
        <div>
            <Container className="artist-profile-description">
                <h1 className="h2 fw-bold mb-2">작품 설명</h1>
                <p className="text-secondary mb-0">작가님의 작가 세계와 작업 방법을 소개해주세요.</p>
                <ArtistReprsntSection reprsntPrdctFileNo={reprsntPrdctFileNo} reprsntPrdctImageNo={reprsntPrdctImageNo} reprsntPrdctImageFile={reprsntPrdctImageFile} handleReprsntPrdctFileNo={handleReprsntPrdctFileNo} formData={formData} setFormData={setFormData} handleChange={handleChange} num={1}/>

                <section className="profile-description-activity">
                    <div className="activity-title-area">
                        <div>
                            <SectionTitle icon="bi-palette" number="2. " title="작품 활동" />
                            <span className="activity-optional">(선택)</span>
                            <p>전시, 수상, 레지던스 등 주요 활동을 입력해주세요.</p>
                        </div>
                    </div>
                    {prdctActList.length === 0 ? (
                        <div className="activity-empty">
                            등록된 작품활동이 없습니다.
                        </div>
                    ) : (
                        <div className="activity-list">
                            {prdctActList.map((prdctAct) => (
                                <div
                                    className="activity-item"
                                    key={`${prdctAct.prdctActNo}-${prdctAct.prdctSn}`}
                                >
                                    <div className="activity-year">
                                        {prdctAct.actBgnde.substring(0, 4)}
                                    </div>
                                    
                                    <div className="activity-content">
                                        {actTyList.find((actTy) => actTy.code === prdctAct.actTyCode)?.codeNm}{" "} {prdctAct.actNm}{", "} {prdctAct.actPlace}
                                    </div>
                                    <button type="button" className="activity-delete-button" onClick={() => handleDeleteOpen(prdctAct)}>
                                        −
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                    <Button type="button" variant="outline-primary" className="activity-add-button" onClick={addPrdctAct}><i className="bi bi-plus-lg me-2"/>활동 추가</Button>
                </section>
                <div className="bottom-button-area">
                    <Button variant="outline-secondary" className="cancel-button" onClick={handlePrev}>
                        이전
                    </Button>

                    <Button className="next-button" onClick={handleNext}>
                        다음
                    </Button>
                </div>

                {showPrdctAct && <ArtistPrdctActRegister
                    prdctActNo={selectedPrdctActNo}
                    prdctSn={selectedPrdctSn}
                    mberNo={selectedMberNo}
                    show={showPrdctAct}
                    onHide={()=>{setShowPrdctAct(false)}}
                    onSaved={fetchActivityTypeList}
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
            </Container>
        </div>
    );
}