import { Button, Form, Image, Modal, Spinner } from "react-bootstrap";
import "./ArtworkAnswerReport.css";
import { useEffect, useRef, useState } from "react";
import { formatDateTime } from "../../utils/dateUtils";
import { FiInfo } from "react-icons/fi";
import api from "../../api/api";

const MAX_LENGTH = 500;

const STTEM = "STTEM";

export default function ArtworkAnswerReport({answerInfo, show, onHide, onSaved}) {
    const [loading, setLoading] = useState(false);
    const [detailResn, setDetailResn] = useState("");
    const [hide, setHide] = useState(true);
    const [error, setError] = useState("");
    const submittingRef = useRef(false);
    const [sttemList, setSttemList] = useState([]);
    const [sttemResnCode, setSttemResnCode] = useState("");

    const canSubmit = sttemResnCode !== "" && (sttemResnCode !== "OTHR" || detailResn.trim() != "") && !loading;

    const handleSubmit = async (e) => {
        e.preventDefault();

        if(!canSubmit || submittingRef.current) {
            return;
        }

        if(!answerInfo.answerNo) {
            setError("신고 대상 정보가 올바르지 않습니다.");
            return;
        }

        submittingRef.current = true;
        setLoading(true);
        setError("");

        try {
            const answerSttemntInDto = {
                answerNo: answerInfo.answerNo,
                detailResn: detailResn,
                sttemntResnCode: sttemResnCode,
                hideAt: hide ? "Y" : "N"
            };

            const response = await api.put("/answer/sttemnt/regist", answerSttemntInDto);
            console.log(response.data?.message ?? "댓글신고 성공");

            try {
                await onSaved?.();
            } catch (refreshError) {
                console.error(error.response?.data?.message ?? "댓글 신고 중 오류 발생");
            }

            onHide();
        } catch (error) {
            setError(error.response?.data?.message ?? "신고 접수 중 오류가 발생하였습니다.")
        } finally {
            submittingRef.current = false;
            setLoading(false);
        }
    };

    const handleSelectReason = (code) => {
        setSttemResnCode(code);
        setError("");
    }

    const handleClose = async () => {
        if(!submittingRef.current) {
            await onSaved?.();

            onHide();
        }
    };

    const handleChangeReason = (e) => {
        setDetailResn(e.target.value.slice(0, MAX_LENGTH));
    };

    useEffect(() => {
        const retrieve = async () => {
            try {
                const sttemResponse = await api.get("/codes/" + STTEM);

                setSttemList(sttemResponse.data?.data ?? []);
            } catch (error) {
                console.error(error.response?.data?.message ?? "신고사유 조회 실패");

                setError(error.response?.data?.message ?? "신고사유 조회 실패");
                setSttemList([]);
            }
        };

        retrieve();
    }, [show, answerInfo])

    return (
        <>
            <Modal show={show} onHide={handleClose} centered dialogClassName="apar-dialog" className="apar-modal" backdrop="static" keyboard={!loading}>
                <Form
                    className="apar-form"
                    onSubmit={handleSubmit}
                >
                    <Modal.Header className="apar-header">
                        <div className="apar-header-content">
                            <Modal.Title className="apar-title">
                                댓글 신고
                            </Modal.Title>
                            <p className="apar-description">
                                부적절한 댓글을 신고해 주세요.
                                신고 내용은 운영 정책에 따라 검토됩니다.
                            </p>
                        </div>
                    </Modal.Header>
                    <Modal.Body className="apar-body">
                        <section className="apar-target-section">
                            <h6 className="apar-section-title">
                                신고 대상 댓글
                            </h6>
                            <div className="apar-target-content">
                                {answerInfo?.fileUrl ? (
                                    <Image
                                        src={answerInfo.fileUrl}
                                        alt={answerInfo?.sj ?? "작품 이미지"}
                                        className="apar-target-image"
                                    />
                                ): (
                                    <div className="apar-empty-image">
                                        이미지 없음
                                    </div>
                                )}

                                <div className="apar-target-info">
                                    <div className="apar-info-row">
                                        <span className="apar-info-label">
                                            작품명
                                        </span>
                                        <span className="apar-info-value">
                                            {answerInfo?.sj ?? "-"}
                                        </span>
                                    </div>
                                    <div className="apar-info-row">
                                        <span className="apar-info-label">
                                            작성자
                                        </span>
                                        <span className="apar-info-value">
                                            {answerInfo?.nm ?? "-"} {answerInfo.writrAt === "Y" ? "작가" : ""}
                                        </span>
                                    </div>
                                    <div className="apar-info-row">
                                        <span className="apar-info-label">
                                            댓글 내용
                                        </span>
                                        <span className="apar-info-value">
                                            {answerInfo?.answerCn ?? "-"}
                                        </span>
                                    </div>
                                    <div className="apar-info-row">
                                        <span className="apar-info-label">
                                            작성일시
                                        </span>
                                        <span className="apar-info-value">
                                            {formatDateTime(answerInfo.writngDt)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </section>
                        <section className="apar-section">
                            <div className="apar-section-heading">
                                <h6 className="apar-section-title">
                                    신고 사유 선택
                                </h6>
                                <span className="apar-required">
                                    필수
                                </span>
                            </div>
                            <div className="apar-reason-list">
                                {sttemList.map((sttem, index) => (
                                    <Form.Check
                                        key={sttem.code}
                                        type="radio"
                                        id={`apar-reason-${sttem.code}`}
                                        name="detailResn"
                                        label={`${index+1}.${sttem.codeNm}`}
                                        value={sttem.code}
                                        checked={sttemResnCode === sttem.code}
                                        onChange={() => handleSelectReason(sttem.code)}
                                        disabled={loading}
                                        className="apar-reason-item"
                                    />
                                ))}
                            </div>
                        </section>
                        <section className="apar-section">
                            <div className="apar-section-heading">
                                <Form.Label
                                    htmlFor="apar-detail"
                                    className="apar-section-title"
                                >
                                    상세 사유 입력
                                </Form.Label>
                                <span className="apar-required">
                                    {sttemResnCode === "OTHR" ? "필수" : "선택"}
                                </span>
                            </div>
                            <div className="apar-textarea-wrapper">
                                <Form.Control
                                    as="textarea"
                                    id="apar-detail"
                                    rows={3}
                                    placeholder="신고 사유를 자세히 입력해 주세요."
                                    value={detailResn}
                                    onChange={handleChangeReason}
                                    maxLength={MAX_LENGTH}
                                    disabled={loading}
                                    className="apar-textarea"
                                />
                                <span className="apar-text-count">
                                    {detailResn.length} / {MAX_LENGTH}
                                </span>
                            </div>
                        </section>
                        <div className="apar-notice">
                            <FiInfo className="apar-notice-icon" />
                            <span>
                                허위 신고나 반복 신고는 제한될 수 있습니다.
                            </span>
                        </div>
                        <div className="apar-agreement">
                            <Form.Check
                                id="apar-agree"
                                type="checkbox"
                                checked={hide}
                                onChange={(e) => setHide(e.target.checked)}
                                disabled={loading}
                                label={
                                    <>
                                        신고한 댓글을 내 화면에서 숨기기
                                        <span className="apar-required apar-agree-required">
                                            기본 체크
                                        </span>
                                    </>
                                }
                            />
                        </div>
                        {error && (
                            <div
                                className="apar-error"
                                role="alert"
                            >
                                {error}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="apar-footer">
                        <Button
                            type="button"
                            variant="outline-secondary"
                            className="apar-cancel-button"
                            onClick={handleClose}
                            disabled={loading}
                        >
                            취소
                        </Button>
                        <Button
                            type="submit"
                            variant="danger"
                            className="apar-submit-button"
                            disabled={!canSubmit}
                        >
                            {loading ? (
                                <>
                                    <Spinner
                                        animation="border"
                                        size="sm"
                                        className="me-2"
                                    />
                                    신고 접수 중
                                </>
                            ) : (
                                "신고하기"
                            )}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </>
    );
}