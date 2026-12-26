import { useEffect, useState } from "react";
import { Button, Dropdown, Form, Image, Modal } from "react-bootstrap";
import { BsChevronLeft } from "react-icons/bs";
import api from "../../api/api";
import "./ArtistPrdctDtls.css";
import { useAuth } from "../../context/AuthContext";
import { FiAlertTriangle, FiChevronRight, FiEdit3, FiEyeOff, FiFlag, FiGlobe, FiHeart, FiImage, FiInfo, FiMoreVertical, FiStar, FiTrash2, FiUserMinus } from "react-icons/fi";
import { getCodeNm } from "../../utils/commonUtils";
import { formatTime } from "../../utils/dateUtils";
import ArtistProfile from "./ArtistProfile";
import ArtistPrdctAll from "./ArtistPrdctAll";
import ArtworkAnswerReport from "../artwork/ArtworkAnswerReport";
import ArtworkWrterReport from "../artwork/ArtworkWrterReport";

const ACT = "ACT"; //할동
const STYPE = "STYPE"; //스타일
const CTGRY = "CTGRY"; //카테고리
const UNIT = "UNIT"; //단위

export default function ArtistPrdctDtls({prdctListNo, prdctNo, mberNo, show, onHide}) {
    const [actList, setActList] = useState([]);
    const [stypeList, setStypeList] = useState([]);
    const [ctgryList, setCtgryList] = useState([]);
    const [unitList, setUnitList] = useState([]);

    const [writrInfo, setWritrInfo] = useState(null);
    const [writrInfoFileNo, setWritrInfoFileNo] = useState(null);
    const [prdctList, setPrdctList] = useState(null);
    const [prdctStyleList, setPrdctStyleList] = useState([]);
    const [prdctFileNo, setPrdctFileNo] = useState(null);
    const [prdctListList, setPrdctListList] = useState([]);
    const [likeCnt, setLikeCnt] = useState(0);
    const [recomendAt, setRecomendAt] = useState("N");
    const [likedAt, setLikedAt] = useState("N");
    const [answerList, setAnswerList] = useState([]);
    const [comment, setComment] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);

    const {user} = useAuth();

    const [showProfileModal, setShowProfileModal] = useState(false);
    const [showPrdctAllModal, setShowPrdctAllModal] = useState(false);

    const [showRetrieve, setShowRetrieve] = useState(false);
    const [answerRegistering, setAnswerRegistering] = useState(false);

    const [selectedPrdct, setSelectedPrdct] = useState(null);

    const [likeProcessing, setLikeProcessing] = useState(false);
    const [recomendProcessing, setRecomendProcessing] = useState(false);

    const [editingAnswerNo, setEditingAnswerNo] = useState(null);
    const [editingAnswerCn, setEditingAnswerCn] = useState("");
    const [answerChanging, setAnswerChanging] = useState(false);
    const [answerDeleting, setAnswerDeleting] = useState(false);

    const [showReportModal, setShowReportModal] = useState(false);
    const [showWrterReportModal, setShowWrterReportModal] = useState(false);
    
    const [answerInfo, setAnswerInfo] = useState({
        answerNo: "",
        fileUrl: "",
        sj: "",
        nm: "",
        answerCn: "",
        writngDt: null,
        writrAt: "",
    });

    const [wrterInfo, setWrterInfo] = useState({
        answerMberNo: "",
        fileUrl: "",
        nm: "",
        answerCn: "",
        writngDt: null,
        writrAt: "",
    });

    const [writrDtls, setWritrDtls] = useState({
        mberNo: "",
        fileUrl: "",
        nm: "",
        writrAt: "",
        selfIntrcn: "",
        writrTyNm: "",
    });

    const handleDetail = () => {
        setShowProfileModal(true);
    };

    const onPrdctClick = (prdct) => {
        setSelectedPrdct({
            prdctListNo: prdct.prdctListNo,
            prdctNo: prdct.prdctNo,
            mberNo: prdct.mberNo
        });
    };

    const onPrdctLike = async (prdctList) => {
        if (!user?.mberNo || likeProcessing) {
            return;
        }

        if(user.mberNo === prdctList.mberNo) {
            return;
        }

        setLikeProcessing(true);

        try {
            let response;
            if (prdctList.processDtlsNo) {
                const userRespnsEtcBindingInDto = {
                    userRespnsProcessDtlsInDto: {
                        processDtlsNo: prdctList.processDtlsNo
                    },
                    prdctListInDto: {
                        prdctListNo: prdctList.prdctListNo,
                        prdctNo: prdctList.prdctNo,
                        mberNo: prdctList.mberNo
                    }
                };

                response = await api.post("/user/respns/prdct/change", userRespnsEtcBindingInDto);
                console.log(response.data?.message);
                setShowRetrieve(prev => !prev);
            } else {
                const prdctListInDto = {
                    prdctListNo: prdctList.prdctListNo,
                    prdctNo: prdctList.prdctNo,
                    mberNo: prdctList.mberNo,
                    sj: prdctList.sj,
                    heartProcessCode: "ARTW",
                    userRespnsCode: "LIKE",
                    ntcnAt: "Y"
                };
                response = await api.post("/user/respns/prdct/regist", prdctListInDto);
                console.log(response.data?.message);
                setShowRetrieve(prev => !prev);
            }
        } catch (error) {
            console.error(error.response?.data?.message, "사용자반응처리내역 처리 실패");
        } finally {
            setLikeProcessing(false);
        }
    };

    const inquiry = () => {

    };

    const handleAnswerChange = (item) => {
        if(answerChanging) {
            return;
        }

        if(!user?.mberNo || user.mberNo !== item.answerMberNo) {
            return;
        }

        setEditingAnswerNo(item.answerNo);
        setEditingAnswerCn(item.answerCn ?? "");
    };

    const handleAnswerDelete = async (item) => {
        if(answerDeleting) {
            return;
        }

        setAnswerDeleting(true);

        try {
            const response = api.delete(`/answer/del/${item.answerNo}/${item.answerMberNo}`);
            console.log(response.data?.message ?? "댓글 정상 삭제 처리 완료");

            setShowRetrieve(prev => !prev);
        } catch (error) {
            console.error(error.response?.data?.message ?? "댓글 삭제 실패");
            alert(error.response?.data?.message ?? "댓글 삭제 실패");
        } finally {
            setAnswerDeleting(false);
        }
    };

    const handleAnswerReport = (item) => {
        setShowReportModal(true);
        setAnswerInfo({
            answerNo: item.answerNo,
            fileUrl: prdctFileNo?.fileUrl ?? "",
            sj: prdctList.sj,
            nm: item.ncnm,
            answerCn: item.answerCn,
            writngDt: item.writngDt,
            writrAt: item.writrAt
        })
    };

    const handleAnswerHide = async (item) => {
        if(user.mberNo === item.answerMberNo) {
            return;
        }

        try {
            const userRespnsEtcBindingInDto = {
                userRespnsProcessDtlsInDto: {
                    heartProcessCode: "WRTR", //작성자
                    userRespnsCode: "HIDE" //숨김
                },
                answerInDto: {
                    answerNo: item.answerNo,
                    answerMberNo: item.answerMberNo
                }
            }

            const response = await api.post("/user/respns/answer/regist", userRespnsEtcBindingInDto);

            console.log(response.data?.message ?? "댓글 숨김 작업 성공" );
            setShowRetrieve(prev => !prev);
        } catch (error) {
            console.error(error.response?.data?.message ?? "댓글 숨김 작업 실패");
        }
    };

    const handleWrtrReport = (item) => {
        setShowWrterReportModal(true);

        setWrterInfo({
            answerMberNo: item.answerMberNo,
            fileUrl: item?.fileUrl ?? "",
            nm: item.ncnm,
            writrAt: item.writrAt
        });
    };

    const handleWrtrHide = async (item) => {
        if(user.mberNo === item.answerMberNo) {
            return;
        }

        try {
            const userRespnsEtcBindingInDto = {
                userRespnsProcessDtlsInDto: {
                    heartProcessCode: "WRTR", //작성자
                    userRespnsCode: "HIDE" //숨김
                },
                answerInDto: {
                    answerMberNo: item.answerMberNo
                }
            }

            const response = await api.post("/user/respns/answer/regist", userRespnsEtcBindingInDto);

            console.log(response.data?.message ?? "작성자 숨김 작업 성공" );
            setShowRetrieve(prev => !prev);
        } catch (error) {
            console.error(error.response?.data?.message ?? "작성자 숨김 작업 실패");
        }
    };

    const handleAnswerChangeCancel = () => {
        if(answerChanging) {
            return;
        }

        setEditingAnswerNo(null);
        setEditingAnswerCn("");
    };

    const handleAnswerChangeSave = async (item) => {
        if(!user?.mberNo || user.mberNo !== item.answerMberNo) {
            return;
        }

        if(answerChanging || editingAnswerNo !== item.answerNo) {
            return;
        }

        const answerCn = editingAnswerCn.trim();

        if(!answerCn || answerCn.length > 500 || answerCn === (item.answerCn ?? "").trim()) {
            return;
        }

        setAnswerChanging(true);

        try {
            const answerInDto = {
                answerNo: item.answerNo,
                answerCn: editingAnswerCn
            };

            const response = await api.put("/answer/change", answerInDto);

            console.log(response.data?.message);

            setEditingAnswerNo(null);
            setEditingAnswerCn("");

            setShowRetrieve(prev => !prev);
        } catch (error) {
            console.error(error.response?.data?.message ?? "댓글 변경 작업 실패");
            alert(error.response?.data?.message ?? "댓글 변경 작업 실패");
        } finally {
            setAnswerChanging(false);
        }
    };

    const onPrdctRecomend = async (prdctList) => {
        if (!user?.mberNo || recomendProcessing) {
            return;
        }

        if(user.mberNo === prdctList.mberNo) {
            return;
        }

        setRecomendProcessing(true);

        try {
            let response;
            if(prdctList.recomendDtlsNo) {
                const userRespnsEtcBindingInDto = {
                    userRespnsProcessDtlsInDto: {
                        processDtlsNo: prdctList.recomendDtlsNo
                    },
                    prdctListInDto: {
                        prdctListNo: prdctList.prdctListNo,
                        prdctNo: prdctList.prdctNo,
                        mberNo: prdctList.mberNo
                    }
                };

                response = await api.post("/user/respns/prdct/change", userRespnsEtcBindingInDto);
                console.log(response.data?.message);
                setShowRetrieve(prev => !prev);
            } else {
                const prdctListInDto = {
                    prdctListNo: prdctList.prdctListNo,
                    prdctNo: prdctList.prdctNo,
                    mberNo: prdctList.mberNo,
                    sj: prdctList.sj,
                    heartProcessCode: "ARTW",
                    userRespnsCode: "RCMD",
                    ntcnAt: "N"
                };
                response = await api.post("/user/respns/prdct/regist", prdctListInDto);
                console.log(response.data?.message);
                setShowRetrieve(prev => !prev);
            }
        } catch (error) {
            console.error(error.response?.data?.message, "사용자반응처리내역 처리 실패");
        } finally {
            setRecomendProcessing(false);
        }
    };

    const handleAnswerRegist = async (e) => {
        e.preventDefault();

        if (!comment.trim() || answerRegistering) {
            return;
        }

        setAnswerRegistering(true);

        try {
            const answerInDto = {
                prdctListNo: prdctListNo,
                prdctNo: prdctNo,
                mberNo: mberNo,
                answerCn: comment.trim()
            };

            const response = await api.post("/answer/regist", answerInDto);
            console.log(response.data?.message ?? "댓글 등록 작업 성공" );

            setComment("");
            setShowRetrieve(prev => !prev);
        } catch (error) {
            console.error(error.response?.data?.message ?? "댓글 등록 작업 실패");
        } finally {
            setAnswerRegistering(false);
        }
    };

    const handleAnswerLike = async (item) => {
        if(user.mberNo === item.answerMberNo) {
            return;
        }

        try {
            let response;
            if(item.likedAt === "Y") {
                response = await api.put("/user/respns/change/" + item.processDtlsNo);
            } else {
                const userRespnsEtcBindingInDto = {
                    userRespnsProcessDtlsInDto: {
                        heartProcessCode: "CMNT", //댓글
                        userRespnsCode: "LIKE" //좋아요
                    },
                    answerInDto: {
                        answerNo: item.answerNo,
                        answerMberNo: item.answerMberNo
                    }
                }

                response = await api.post("/user/respns/answer/regist", userRespnsEtcBindingInDto);
            }

            console.log(response.data?.message ?? "좋아요 여부 작업 성공" );
            setShowRetrieve(prev => !prev);
        } catch (error) {
            console.error(error.response?.data?.message ?? "좋아요 여부 작업 실패");
        }
    };

    const cancel = () => {
        setShowPrdctAllModal(false);
        setShowRetrieve(prev => !prev);
    }

    const handlePrdctAll = () => {
        setShowPrdctAllModal(true);

        setWritrDtls({
            mberNo: writrInfo.mberNo,
            fileUrl: writrInfoFileNo?.fileUrl ?? "",
            nm: writrInfo.nm,
            writrAt: "Y",
            selfIntrcn: writrInfo.selfIntrcn,
            writrTyNm: writrInfo?.actCode ? getCodeNm(actList, writrInfo.actCode) : ""
        });
    };

    useEffect(() => {
        setComment("");
        setEditingAnswerNo(null);
        setEditingAnswerCn("");
    }, [show, prdctListNo, prdctNo, mberNo]);

    useEffect(() => {
        if (!show) {
            setShowProfileModal(false);
            setShowPrdctAllModal(false);
            setSelectedPrdct(null);
        }
    }, [show]);

    useEffect(() => {
        if (!show) {
            return;
        }

        const controller = new AbortController();
        const signal = controller.signal;

        const retrieveCodes = async () => {
            try {
                const [
                    actResponse,
                    stypeResponse,
                    ctgryResponse,
                    unitResponse
                ] = await Promise.all([
                    api.get("/codes/" + ACT, {signal}),
                    api.get("/codes/" + STYPE, {signal}),
                    api.get("/codes/" + CTGRY, {signal}),
                    api.get("/codes/" + UNIT, {signal})
                ]);

                if (signal.aborted) {
                    return;
                }

                setActList(actResponse.data?.data ?? []);
                setStypeList(stypeResponse.data?.data ?? []);
                setCtgryList(ctgryResponse.data?.data ?? []);
                setUnitList(unitResponse.data?.data ?? []);

            } catch (error) {
                if (signal.aborted || error.code === "ERR_CANCELED") {
                    return;
                }

                console.error("공통코드 조회 실패", error);
            }
        };

        retrieveCodes();

        return () => controller.abort();
    }, [show]);

    useEffect(() => {
        if (!show || !prdctListNo || !prdctNo || !mberNo) {
            return;
        }

        const controller = new AbortController();
        const signal = controller.signal;

        setLoading(true);
        setError(false);

        const retrieve = async () => {
            try {
                const response = await api.post(
                    "/prdct/list/detail/get",
                    {
                        prdctListInDto: {
                            prdctListNo,
                            prdctNo,
                            mberNo
                        },
                        inqireMberNo: user?.mberNo ?? null
                    },
                    {signal}
                );

                if (signal.aborted) {
                    return;
                }

                const data = response.data?.data;

                console.log(data?.writrInfoOutDto)
                setWritrInfo(data?.writrInfoOutDto ?? null);
                setWritrInfoFileNo(data?.writrFileDtlsOutDto ?? null);
                setPrdctList(data?.prdctListOutDto ?? null);
                setPrdctStyleList(data?.prdctStyleOutDtoList ?? []);
                setPrdctFileNo(data?.prdctFileNo ?? null);
                setPrdctListList(data?.prdctListFileInfoList ?? []);
                setLikeCnt(data?.likeCnt ?? 0);
                setRecomendAt(data?.recomendAt ?? "N");
                setLikedAt(data?.likedAt ?? "N");
                setAnswerList(data?.answerOutDtoList ?? []);

            } catch (error) {
                if (signal.aborted || error.code === "ERR_CANCELED") {
                    return;
                }

                console.error(
                    error.response?.data?.message ?? "조회 실패"
                );

                setWritrInfo(null);
                setWritrInfoFileNo(null);
                setPrdctList(null);
                setPrdctStyleList([]);
                setPrdctFileNo(null);
                setPrdctListList([]);
                setLikeCnt(0);
                setRecomendAt("N");
                setLikedAt("N");
                setAnswerList([]);
                setError(true);

            } finally {
                if (!signal.aborted) {
                    setLoading(false);
                }
            }
        };

        retrieve();

        return () => controller.abort();

    }, [
        show,
        prdctListNo,
        prdctNo,
        mberNo,
        user?.mberNo,
        showRetrieve
    ]);

    return (
        <>
            <Modal show={show} onHide={onHide} fullscreen scrollable className="apd-container" aria-labelledby="apd-prdct-title">
                <Modal.Header className="apd-header">
                    <Button type="button" variant="link" onClick={onHide} aria-label="뒤로가기" className="apd-icon-button apd-back-button">
                        <BsChevronLeft/>
                    </Button>
                </Modal.Header>
                <Modal.Body className="apd-body">
                    {loading && (
                        <div className="apd-empty">조회 중입니다.</div>
                    )}

                    {!loading && error && (
                        <div className="apd-empty">작품 목록 상세 조회에 실패했습니다.</div>
                    )}

                    {!loading && !error && !prdctList && (
                        <div className="apd-empty">등록된 작품 목록 정보가 없습니다.</div>
                    )}

                    {!loading && !error && prdctList && (
                        <div className="apd-content">
                            <section className="apd-detail-grid">
                                <div className="apd-main-image">
                                    {prdctFileNo?.fileUrl ? (
                                        <Image
                                            src={prdctFileNo.fileUrl}
                                            alt={prdctList.sj}
                                        />
                                    ) : (
                                        <div className="apd-image-placeholder">
                                            <FiImage />
                                        </div>
                                    )}
                                </div>
                                <div className="apd-detail-info">
                                    {prdctList.newAt === 'Y' && (
                                        <span className="apd-new-badge">
                                            신작
                                        </span>
                                    )}
                                    <h1 id="apd-prdct-title" className="apd-prdct-title">
                                        {prdctList.sj}
                                    </h1>
                                    <div className="apd-artist">
                                        <div className="apd-artist-image">
                                            {writrInfoFileNo?.fileUrl ? (
                                                <Image
                                                    src={writrInfoFileNo.fileUrl}
                                                    alt={writrInfo?.nm ?? ""}
                                                />
                                            ) : (
                                                <div className="apd-image-placeholder apd-profile-placeholder">
                                                    <FiImage />
                                                </div>
                                            )}
                                        </div>
                                        <div className="apd-artist-info">
                                            <div className="apd-artist-name">
                                                {writrInfo?.nm ?? ""}
                                            </div>
                                            <div className="apd-artist-type">
                                                {writrInfo?.actCode
                                                    ? getCodeNm(actList, writrInfo.actCode)
                                                    : ""}
                                            </div>
                                            <Button
                                                type="button"
                                                variant="outline-primary"
                                                className="apd-profile-button"
                                                onClick={handleDetail}
                                            >
                                                작가 프로필 보기
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="apd-divider" />
                                    <dl className="apd-meta-list">
                                        <div className="apd-meta-row">
                                            <dt>제작 연도</dt>
                                            <dd>{prdctList.mnfctYear}</dd>
                                        </div>
                                        {prdctList.mnfctTechnic && (
                                            <div className="apd-meta-row">
                                                <dt>제작 기법</dt>
                                                <dd>{prdctList.mnfctTechnic}</dd>
                                            </div>
                                        )}
                                        {prdctList.mgBegin != null &&
                                            prdctList.mgEnd != null && (
                                                <div className="apd-meta-row">
                                                    <dt>작품 크기</dt>
                                                    <dd>
                                                        {prdctList.mgBegin}
                                                        {" × "}
                                                        {prdctList.mgEnd}
                                                        {" "}
                                                        {getCodeNm(unitList, prdctList.unitCode)}
                                                    </dd>
                                                </div>
                                            )}
                                        <div className="apd-meta-row">
                                            <dt>작품 분류</dt>
                                            <dd>{getCodeNm(ctgryList, prdctList.ctgryCode)}</dd>
                                        </div>
                                    </dl>
                                    <div className="apd-style-section">
                                        <div className="apd-style-label">
                                            작품 스타일
                                            <FiInfo title="작품의 특징과 표현 방식"/>
                                        </div>
                                        <div className="apd-style-list">
                                            {prdctStyleList && (
                                                prdctStyleList.map(prdctStyle => (
                                                    <span key={`${prdctStyle.prdctStyleNo}-${prdctStyle.sn}`} className="apd-style-chip">
                                                        {getCodeNm(stypeList, prdctStyle.styleCode)}
                                                    </span>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                    <div className="apd-meta-row apd-public-row">
                                        <span className="apd-meta-label">
                                            공개 설정
                                        </span>
                                        <span className="apd-public-value">
                                            <FiGlobe />
                                            {prdctList.othbcAt === "Y" ? "전체 공개" : "미공개"}
                                        </span>
                                    </div>
                                    <div className="apd-divider" />
                                    <button
                                        type="button"
                                        className={`apd-like-button ${
                                            likedAt === "Y" ? "active" : ""
                                        }`}
                                        aria-pressed={likedAt === "Y"}
                                        disabled={likeProcessing}
                                        onClick={() => onPrdctLike(prdctList)}
                                    >
                                        <FiHeart />
                                        <span>
                                            <strong>
                                                {likeCnt}
                                            </strong>
                                            명이 좋아해요.
                                        </span>
                                    </button>
                                    <div className="apd-action-list">
                                        <Button
                                            type="button"
                                            variant="outline-primary"
                                            className={
                                                `apd-recommend-button ${recomendAt === "Y" ? "active" : ""}`
                                            }
                                            aria-pressed={recomendAt === "Y"}
                                            disabled={recomendProcessing}
                                            onClick={() => onPrdctRecomend(prdctList)}
                                        >
                                            <FiStar/>
                                            {recomendAt === "Y" ? "추천 완료" : "추천하기"}
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="primary"
                                            className="apd-inquiry-button"
                                            onClick={() => inquiry(prdctList)}
                                        >
                                            작품 문의하기
                                        </Button>
                                    </div>
                                </div>
                                <div className="apd-description">
                                    {prdctList.mgDc}
                                </div>
                            </section>
                            <section className="apd-related-section">
                                <div className="apd-section-header">
                                    <h2 className="apd-section-title">
                                        관련 작품
                                    </h2>
                                    <button
                                        type="button"
                                        className="apd-view-all"
                                        onClick={handlePrdctAll}
                                    >
                                        전체 보기
                                        <FiChevronRight/>
                                    </button>
                                </div>
                                <div className="apd-related-list">
                                    {prdctListList.length > 0 ? (
                                        <>
                                            {prdctListList.map( prdct => (
                                                <button
                                                    type="button"
                                                    key={`${prdct.prdctListNo}-${prdct.prdctNo}-${prdct.mberNo}`}
                                                    className="apd-related-card"
                                                    onClick={() => onPrdctClick(prdct)}
                                                >
                                                    <div className="apd-related-image">
                                                        <Image
                                                            src={prdct.fileUrl}
                                                            alt={prdct.sj}
                                                        />
                                                    </div>
                                                    <div className="apd-related-info">
                                                        <div className="apd-related-title">
                                                            {prdct.sj}
                                                        </div>
                                                        <div className="apd-related-artist">
                                                            {writrInfo.nm}
                                                        </div>
                                                        <div className="apd-related-meta">
                                                            {prdct.mnfctYear}{prdct.mnfctTechnic && (<>, {prdct.mnfctTechnic}</>)}
                                                        </div>
                                                        <div className="apd-related-footer">
                                                            <span>{prdct.mgBegin} x {prdct.mgEnd} {" "} {getCodeNm(unitList, prdct.unitCode)}</span>
                                                            <span className="apd-related-like">
                                                                <FiHeart />
                                                                {prdct.likeCnt}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </button>
                                            ))}
                                        </>
                                    ) : (
                                        <div className="apd-empty">등록된 작품 목록 리스트 정보가 없습니다.</div>
                                    )}
                                </div>
                            </section>
                            <section className="apd-comment-section">
                                <div className="apd-section-header">
                                    <h2 className="apd-section-title">
                                        댓글 ({answerList.length})
                                    </h2>
                                </div>
                                <Form
                                    className="apd-comment-form"
                                    onSubmit={handleAnswerRegist}
                                >
                                    <div className="apd-comment-profile">
                                        {user?.fileUrl ? (
                                            <Image
                                                src={user.fileUrl}
                                                alt={user?.ncnm ?? ""}
                                            />
                                        ) : (
                                            <div className="apd-image-placeholder apd-profile-placeholder">
                                                <FiImage/>
                                            </div>
                                        )}
                                    </div>
                                    <Form.Control
                                        as="textarea"
                                        rows={1}
                                        value={comment}
                                        maxLength={500}
                                        className="apd-comment-input"
                                        placeholder="댓글을 입력하세요"
                                        aria-label="댓글 입력"
                                        onChange={e => setComment(e.target.value)}
                                    />
                                    <Button
                                        type="submit"
                                        variant="primary"
                                        className="apd-comment-register"
                                        disabled={!comment.trim() || answerRegistering}
                                    >
                                        {answerRegistering ? "등록 중..." : "등록"}
                                    </Button>
                                </Form>
                                <div className="apd-comment-list">
                                    {answerList.map(item => (
                                        <div className="apd-comment-item" key={item.answerNo}>
                                            <div className="apd-comment-profile">
                                                {item?.fileUrl ? (
                                                    <Image
                                                        src={item.fileUrl}
                                                        alt={item?.ncnm ?? ""}
                                                    />
                                                ) : (
                                                    <div className="apd-image-placeholder apd-profile-placeholder">
                                                        <FiImage/>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="apd-comment-content">
                                                <div className="apd-comment-heading">
                                                    <span className="apd-comment-name">
                                                        {item.ncnm}
                                                    </span>
                                                    <span className="apd-comment-date">
                                                        {formatTime(item.writngDt)} {item.writrAt === "Y" ? (user.mberNo === item.answerMberNo ? "[작품 작가]" : "[작가]") : ""}
                                                    </span>
                                                </div>
                                                {editingAnswerNo === item.answerNo ? (
                                                    <div className="apd-comment-edit">
                                                        <Form.Control
                                                            as="textarea"
                                                            rows={1}
                                                            maxLength={500}
                                                            value={editingAnswerCn}
                                                            className="apd-comment-edit-input"
                                                            placeholder="댓글을 입력하세요"
                                                            aria-label="댓글 입력"
                                                            disabled={!editingAnswerCn.trim() || answerChanging}
                                                            autoFocus
                                                            onChange={e => setEditingAnswerCn(e.target.value)}
                                                        />
                                                        <div className="apd-comment-edit-footer">
                                                            <span className="apd-comment-edit-length">
                                                                {editingAnswerCn.length / 500}
                                                            </span>
                                                            <div className="apd-comment-edit-buttons">
                                                                <Button
                                                                    type="button"
                                                                    variant="outline-secondary"
                                                                    className="apd-comment-edit-cancel"
                                                                    disabled={answerChanging}
                                                                    onClick={handleAnswerChangeCancel}
                                                                >
                                                                    취소
                                                                </Button>
                                                                <Button
                                                                    type="button"
                                                                    variant="primary"
                                                                    className="apd-comment-edit-save"
                                                                    disabled={
                                                                        answerChanging ||
                                                                        !editingAnswerCn.trim() ||
                                                                        editingAnswerCn.length > 500 ||
                                                                        editingAnswerCn.trim() === (item.answerCn ?? "").trim()
                                                                    }
                                                                    onClick={() => handleAnswerChangeSave(item)}
                                                                >
                                                                    {answerChanging ? "저장 중..." : "저장"}
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="apd-comment-text">
                                                        {item.answerCn}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="apd-comment-actions">
                                                <button
                                                    type="button"
                                                    className={`apd-comment-like ${item.likedAt === "Y" ? "active" : ""}`}
                                                    aria-pressed={item.likedAt === "Y"}
                                                    onClick={() => handleAnswerLike(item)}
                                                >
                                                    <FiHeart />
                                                    <span>
                                                        {item.likeCnt}
                                                    </span>
                                                </button>
                                                {user?.mberNo && (
                                                    <Dropdown
                                                        align="end"
                                                        className="apd-comment-dropdown"
                                                    >
                                                        <Dropdown.Toggle
                                                            as="button"
                                                            type="button"
                                                            className="apd-icon-button apd-comment-more apd-dropdown-toggle"
                                                            aria-label="댓글 메뉴"
                                                        >
                                                            <FiMoreVertical/>
                                                        </Dropdown.Toggle>
                                                        <Dropdown.Menu className="apd-comment-menu">
                                                            {user.mberNo === item.answerMberNo ? (
                                                                <>
                                                                    <Dropdown.Item
                                                                        as="button"
                                                                        type="button"
                                                                        className="apd-comment-menu-item"
                                                                        disabled={answerChanging || editingAnswerNo === item.answerNo}
                                                                        onClick={() => handleAnswerChange(item)}
                                                                    >
                                                                        <FiEdit3 />
                                                                        <span>변경</span>
                                                                    </Dropdown.Item>
                                                                    <Dropdown.Divider />
                                                                    <Dropdown.Item
                                                                        as="button"
                                                                        type="button"
                                                                        className="apd-comment-menu-item apd-menu-danger"
                                                                        disabled={answerDeleting}
                                                                        onClick={() => handleAnswerDelete(item)}
                                                                    >
                                                                        <FiTrash2 />
                                                                        <span>삭제</span>
                                                                    </Dropdown.Item>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Dropdown.Item
                                                                        as="button"
                                                                        type="button"
                                                                        className="apd-comment-menu-item"
                                                                        onClick={() => handleAnswerReport(item)}
                                                                    >
                                                                        <FiFlag/>
                                                                        <span>댓글 신고</span>
                                                                    </Dropdown.Item>
                                                                    <Dropdown.Item
                                                                        as="button"
                                                                        type="button"
                                                                        className="apd-comment-menu-item"
                                                                        onClick={() => handleAnswerHide(item)}
                                                                    >
                                                                        <FiEyeOff/>
                                                                        <span>댓글 숨기기</span>
                                                                    </Dropdown.Item>
                                                                    <Dropdown.Divider />
                                                                    <Dropdown.Item
                                                                        as="button"
                                                                        type="button"
                                                                        className="apd-comment-menu-item apd-menu-danger"
                                                                        onClick={() => handleWrtrReport(item)}
                                                                    >
                                                                        <FiAlertTriangle />
                                                                        <span>작성자 신고</span>
                                                                    </Dropdown.Item>
                                                                    <Dropdown.Item
                                                                        as="button"
                                                                        type="button"
                                                                        className="apd-comment-menu-item apd-menu-danger"
                                                                        onClick={() => handleWrtrHide(item)}
                                                                    >
                                                                        <FiUserMinus />
                                                                        <span>작성자 숨기기</span>
                                                                    </Dropdown.Item>
                                                                </>
                                                            )}
                                                        </Dropdown.Menu>
                                                    </Dropdown>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                    {answerList.length === 0 && (
                                        <div className="apd-comment-empty">
                                            등록된 댓글이 없습니다.
                                        </div>
                                    )}
                                </div>
                            </section>
                        </div>
                    )}
                </Modal.Body>
            </Modal>

            {showProfileModal && <ArtistProfile
                show={showProfileModal}
                onHide={() => setShowProfileModal(false)}
                mberNo={mberNo}
            />}

            {showPrdctAllModal && <ArtistPrdctAll
                writrDtls={writrDtls}
                show={showPrdctAllModal}
                onHide={cancel}
            />}

            {selectedPrdct && (
                <ArtistPrdctDtls
                    prdctListNo={selectedPrdct.prdctListNo}
                    prdctNo={selectedPrdct.prdctNo}
                    mberNo={selectedPrdct.mberNo}
                    show={true}
                    onHide={() => setSelectedPrdct(null)}
                />
            )}

            {showReportModal && (
                <ArtworkAnswerReport
                    answerInfo={answerInfo}
                    show={true}
                    onHide={() => setShowReportModal(false)}
                    onSaved={() => setShowRetrieve(prev => !prev)}
                />
            )}

            {showWrterReportModal && (
                <ArtworkWrterReport
                    wrterInfo={wrterInfo}
                    show={true}
                    onHide={() => setShowWrterReportModal(false)}
                    onSaved={() => setShowRetrieve(prev => !prev)}
                />
            )}
        </>
    );
}