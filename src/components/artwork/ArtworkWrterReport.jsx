import { Button, Form, Image, Modal, Spinner } from "react-bootstrap";
import "./ArtworkWrterReport.css";
import api from "../../api/api";
import { useEffect, useState } from "react";
import { FiInfo, FiUser } from "react-icons/fi";
import { formatDateTime } from "../../utils/dateUtils";
import { useRef } from "react";

const MAX_LENGTH = 500;

const WRTER_STTEM = "WRTER_STTEM";

export default function ArtworkWrterReport({wrterInfo, show, onHide, onSaved}) {
    const [wrterSttemList, setWrterSttemList] = useState([]);
    const [error, setError] = useState("");
    const [wrterSttemntResnCode, setWrterSttemntResnCode] = useState("");
    const [loading, setLoading] = useState(false);
    const [answer, setAnswer] = useState(null);
    const [detailResn, setDetailResn] = useState("");
    const [hide, setHide] = useState(true);
    const submittingRef = useRef(false);

    const canSubmit = wrterSttemList.some(item => item.code === wrterSttemntResnCode) && (wrterSttemntResnCode !== "OTHR" || detailResn.trim() !== "") && !loading;

    const handleClose = async () => {
        if(!submittingRef.current) {
            await onSaved?.();

            onHide();
        }
    }

    const handleSelectReasn = (code) => {
        setWrterSttemntResnCode(code);
        setError("");
    }

    const handleChangeReason = (e) => {
        setDetailResn(e.target.value.slice(0, MAX_LENGTH));
    }

    const handleSubmit = async (e) => {
        e.preventDefault();

        if(!canSubmit || submittingRef.current) {
            return;
        }

        if(!wrterInfo?.answerMberNo) {
            setError("신고 대상 정보가 올바르지 않습니다.");
            return;
        }

        submittingRef.current = true;
        setLoading(true);
        setError("");

        try {
            const iSttemntInDto = {
                trgetMberNo: wrterInfo.answerMberNo,
                wrterSttemntResnCode: wrterSttemntResnCode,
                detailResn: detailResn,
                hideAt: hide ? "Y" : "N"
            };

            const response = api.post("/wrter/sttemnt/regist", iSttemntInDto);
            console.log(response.data?.message ?? "작성자 신고 성공");

            try {
                await onSaved?.();
            } catch (refreshError) {
                console.error("신고 완료 후 화면 갱신 실패", refreshError);
            }
            onHide();
        } catch (error) {
            setError(error.response?.data?.message ?? "신고 접수 중 오류 발생");
        } finally {
            submittingRef.current = false;
            setLoading(false);
        }
    }

    useEffect(() => {
        if(!show) return;

        setError("");
        setWrterSttemList([]);
        setAnswer(null);

        const controller = new AbortController();
        const signal = controller.signal;

        const retrieve = async () => {
            try {
                const [wrterSttemResponse, response] = await Promise.all([
                    api.get("/codes/" + WRTER_STTEM, {signal}),
                    api.get(`/answer/${wrterInfo.answerMberNo}`, {signal})
                ]);

                if(signal.aborted) return;

                setWrterSttemList(wrterSttemResponse.data?.data ?? []);
                setAnswer(response.data?.data ?? null);
            } catch (error) {
                if(signal.aborted) return;

                console.error(error.response?.data?.message ?? "신고사유 조회 실패");
                setError(error.response?.data?.message ?? "신고사유 조회 실패");
                setWrterSttemList([]);
                setAnswer(null);
            }
        };

        retrieve();

        return () => controller.abort();
    }, [show, wrterInfo]);

    return (
        <>
            <Modal show={show} onHide={handleClose} centered dialogClassName="apwr-dialog" className="apwr-modal" backdrop="static" keyboard={!loading}>
                <Form
                    className="apwr-form"
                    onSubmit={handleSubmit}
                >
                    <Modal.Header className="apwr-header">
                        <div className="apwr-header-content">
                            <Modal.Title className="apwr-title">
                                작성자 신고
                            </Modal.Title>
                            <p className="apwr-description">
                                부적절한 댓글을 지속적으로 작성하는 회원을 신고해 주세요.
                                신고 내용은 운영 정책에 따라 검토됩니다.
                            </p>
                        </div>
                    </Modal.Header>
                    <Modal.Body className="apwr-body">
                        <section className="apwr-target-section">
                            <h6 className="apwr-section-title">
                                신고 대상 작성자
                            </h6>
                            <div className="apwr-target-content">
                                {wrterInfo?.fileUrl ? (
                                    <Image
                                        src={wrterInfo.fileUrl}
                                        alt={wrterInfo?.nm ?? "작성자 프로필"}
                                        className="apwr-target-image"
                                    />
                                ) : (
                                    <div className="apwr-empty-image">
                                        <FiUser aria-hidden="true" />
                                    </div>
                                )}
                                <div className="apwr-target-info">
                                    <div className="apwr-writer-heading">
                                        <strong className="apwr-writer-name">
                                            {wrterInfo?.nm || "-"}
                                            {wrterInfo?.writrAt === "Y" ? "작가" : ""}
                                        </strong>
                                        <span className="apwr-required">
                                            {wrterInfo?.writrAt === "Y" ? "작가" : "일반회원"}
                                        </span>
                                    </div>
                                    <div className="apwr-info-row">
                                        <span className="apwr-info-label">
                                            최근 댓글 내용
                                        </span>
                                        <span className="apwr-info-value">
                                            {answer?.answerCn || "-"}
                                        </span>
                                    </div>
                                    <div className="apwr-info-row">
                                        <span className="apwr-info-label">
                                            최근 활동 시간
                                        </span>
                                        <span className="apwr-info-value">
                                            {formatDateTime(answer?.writngDt) || "-"}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </section>
                        <section className="apwr-section">
                            <div className="apwr-section-heading">
                                <h6 className="apwr-section-title">
                                    신고 사유 선택
                                </h6>
                                <span className="apwr-required">
                                    필수
                                </span>
                            </div>
                            <div className="apwr-reason-list">
                                {wrterSttemList.map((wrterSttem, index) => (
                                    <Form.Check
                                        key={wrterSttem.code}
                                        type="radio"
                                        id={`apwr-reasno-${wrterSttem.code}`}
                                        name="detailResn"
                                        label={`${index+1}.${wrterSttem.codeNm}`}
                                        value={wrterSttem.code}
                                        checked={wrterSttemntResnCode === wrterSttem.code}
                                        onChange={() => handleSelectReasn(wrterSttem.code)}
                                        disabled={loading}
                                        className="apwr-reason-item"
                                    />
                                ))}
                            </div>
                        </section>
                        <section className="apwr-section">
                            <div className="apwr-section-heading">
                                <Form.Label
                                    htmlFor="apwr-detail"
                                    className="apwr-section-title"
                                >
                                    상세 신고 내용
                                </Form.Label>
                                <span className="apwr-required">
                                    {wrterSttemntResnCode === "OTHR" ? "필수" : "선택"}
                                </span>
                            </div>
                            <div className="apwr-textarea-wrapper">
                                <Form.Control
                                    as="textarea"
                                    id="apwr-detail"
                                    rows={3}
                                    placeholder="신고 사유를 구체적으로 입력해 주세요."
                                    value={detailResn}
                                    onChange={handleChangeReason}
                                    maxLength={MAX_LENGTH}
                                    disabled={loading}
                                    className="apwr-textarea"
                                />
                                <span className="apwr-text-count">
                                    {detailResn.length} / {MAX_LENGTH}
                                </span>
                            </div>
                        </section>
                        <div className="apwr-notice">
                            <FiInfo className="apwr-notice-icon" />
                            <span>
                                신고된 작성자는 관리자 확인 후 운영 정책에 따라 댓글 작성 제한 등의 조치가 이루어질 수 있습니다.
                            </span>
                        </div>
                        <div className="apwr-hide-option">
                            <Form.Check
                                id="apwr-hide"
                                type="checkbox"
                                checked={hide}
                                disabled={loading}
                                onChange={(e) => setHide(e.target.checked)}
                                label={
                                    <>
                                        해당 작성자의 댓글을 내 화면에서 숨기기
                                        <span className="apwr-required apwr-hide-badge">
                                            기본 체크
                                        </span>
                                    </>
                                }
                            />
                        </div>
                        {error && (
                            <div className="apwr-error" role="alert">
                                {error}
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer className="apwr-footer">
                        <Button
                            type="button"
                            variant="outline-secondary"
                            className="apwr-cancel-button"
                            onClick={handleClose}
                            disabled={loading}
                        >
                            취소
                        </Button>
                        <Button
                            type="submit"
                            variant="danger"
                            className="apwr-submit-button"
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
    )
}