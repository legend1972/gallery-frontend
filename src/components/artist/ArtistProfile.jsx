import { Button, Card, Image, Modal } from "react-bootstrap";
import {BsChevronLeft, BsFlower1, BsPalette} from "react-icons/bs";
import {FaHeart, FaMapMarkedAlt, FaUserCircle} from "react-icons/fa";
import "./ArtistProfile.css";
import { useEffect, useRef, useState } from "react";
import api from "../../api/api";
import { FiChevronRight, FiHeart, FiImage } from "react-icons/fi";
import {getCodeNm, formatCount, getSafeUrl} from "../../utils/commonUtils";
import { formatPeriod } from "../../utils/dateUtils";
import Icon from "../common/Icon";
import { useAuth } from "../../context/AuthContext";
import ArtistPrdctActHistory from "./ArtistPrdctActHistory";
import ArtistPrdctAll from "./ArtistPrdctAll";
import ArtistPrdctDtls from "./ArtistPrdctDtls";

export default function ArtistProfile({show, onHide, mberNo}) {
    const act = useRef("ACT");
    const [actList, setActList] = useState([]);

    const actTy = useRef("ACT_TY");
    const [actTyList, setActTyList] = useState([]);

    const unit = useRef("UNIT");
    const [unitList, setUnitList] = useState([]);

    const site = useRef("SITE");
    const [siteList, setSiteList] = useState([]);

    const [writrInfo, setWritrInfo] = useState(null);
    const [prdctActList, setPrdctActList] = useState([]);
    const [writrUrlList, setWritrUrlList] = useState([]);
    const [prdctListList, setPrdctListList] = useState([]);
    const [prdctFileDtlsList, setPrdctFileDtlsList] = useState([]);
    const [writrFileDtls, setWritrFileDtls] = useState(null);

    const [seletedPrdctListNo, setSeletedPrdctListNo] = useState(null);
    const [seletedPrdctNo, setSeletedPrdctNo] = useState(null);
    const [seletedMberNo, setSeletedMberNo] = useState(null);

    const [showPrdctModal, setShowPrdctModal] = useState(false);
    const [showPrdctActModal, setShowPrdctActModal] = useState(false);
    const [showPrdctAllModal, setShowPrdctAllModal] = useState(false);

    const artsLikeCnt = useRef(0);

    const {user} = useAuth();

    const onPrdctActAll = () => {
        setSeletedMberNo(mberNo);
        setShowPrdctActModal(true);
    };

    const onPrdctAll = () => {
        setSeletedMberNo(mberNo);
        setShowPrdctAllModal(true);
    };

    const onPrdctLike = async (prdctList) => {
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
            }
        } catch (error) {
            console.error(error.response?.data?.message, "사용자반응처리내역 처리 실패");
        }

        retrieveProfile();
    };

    const onPrdctClick = (prdctList) => {
        setSeletedPrdctListNo(prdctList.prdctListNo);
        setSeletedPrdctNo(prdctList.prdctNo);
        setSeletedMberNo(prdctList.mberNo);
        setShowPrdctModal(true);
    };

    const retrieveProfile = async () => {
        
        try {
            const writrInfoInDto = {
                mberNo: mberNo
            };

            const [actListResponse, actTyListResponse, unitListResponse, siteListResponse, response] = await Promise.all([
                api.get("/codes/" + act.current),
                api.get("/codes/" + actTy.current),
                api.get("/codes/" + unit.current),
                api.get("/codes/" + site.current),
                api.post("/artist/profile/me", writrInfoInDto)
            ]);

            const data = response.data?.data;
            
            setWritrInfo(data?.writrInfoOutDto ?? null);
            setPrdctActList(data?.prdctActOutDtoList ?? []);
            setWritrUrlList(data?.writrUrlOutDtoList ?? []);
            setPrdctListList(data?.prdctListOutDtoList ?? []);
            setPrdctFileDtlsList(data?.prdctFileDtlsOutDtoList, []);
            setWritrFileDtls(data?.writrFileDtlsOutDto ?? null);
            artsLikeCnt.current = data?.artsLikeCnt;

            setActList(actListResponse.data?.data ?? []);
            setActTyList(actTyListResponse.data?.data ?? []);
            setUnitList(unitListResponse.data?.data ?? []);
            setSiteList(siteListResponse.data?.data ?? []);
    } catch (error) {
            console.error(error.response?.data?.message ?? "프로필 정보 조회 실패");
            alert(error.response?.data?.message ?? "프로필 정보 조회 실패");

            setWritrInfo(null);
            setPrdctActList([]);
            setWritrUrlList([]);
            setPrdctListList([]);
            setPrdctFileDtlsList([]);
            setWritrFileDtls(null);
            artsLikeCnt.current = 0;

            setActList([]);
            setActTyList([]);
            setUnitList([]);
            setSiteList([]);
        }
    };

    useEffect(() => {
        if(!show || !mberNo) {
            return;
        }

        retrieveProfile();
    }, [show, mberNo]);

    return (
        <>
            <Modal show={show} onHide={onHide} className="apf-container" fullscreen scrollable>
                <Modal.Header >
                    <Button variant="link" onClick={onHide} aria-label="뒤로가기">
                        <BsChevronLeft/>
                    </Button>
                </Modal.Header>
                    {writrInfo && (
                        <Modal.Body>
                            <section className="apf-profile">
                                <div className="apf-profile-image-wrap">
                                    {writrFileDtls.fileUrl ? (
                                        <Image
                                            src={writrFileDtls.fileUrl}
                                            alt="작가 사진"
                                            fluid
                                            roundedCircle
                                            className="apf-profile-image"
                                        />
                                    ) : (
                                        <FaUserCircle className="apf-profile-placeholder"/>
                                    )}
                                </div>
                                <div className="apf-profile-info">
                                    <h1 className="apf-artist-name">
                                        {writrInfo.nm}
                                    </h1>

                                    <div>
                                        {getCodeNm(actList, writrInfo.actCode)}
                                    </div>

                                    {writrInfo.actArea && (
                                        <div className="apf-artist-location">
                                            <FaMapMarkedAlt />
                                            <span>
                                                {writrInfo.actArea}
                                            </span>
                                        </div>
                                    )}

                                    <div className="apf-profile-stats">
                                        <div className="apf-stat-item">
                                            <FiImage />
                                            <span>
                                                작품 {formatCount(prdctListList.length)}
                                            </span>
                                        </div>
                                        <span className="apf-stat-divider" />
                                        <div className="apf-stat-item">
                                            <FiHeart />
                                            <span>
                                                {formatCount(artsLikeCnt.current)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {writrUrlList.length > 0 && (
                                <Card className="apf-section">
                                    <h2 className="apf-section-title">
                                        SNS 링크
                                    </h2>
                                        <div className="apf-sns-list">
                                            {writrUrlList.map(writrUrl => {
                                                const url = getSafeUrl(writrUrl.url);
                                                if (!url) return null;

                                                const codeNm = siteList.find(site => site.code === writrUrl.siteCode)?.codeNm;
                                                const iconNm = siteList.find(site => site.code === writrUrl.siteCode)?.rm;
                                                
                                                return (
                                                    <a 
                                                        key={`${writrUrl.urlNo}-${writrUrl.sn}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="apf-sns-item"
                                                        href={url}
                                                    >
                                                        <span
                                                            className={
                                                                `apf-sns-icon ${String(codeNm ?? writrUrl.siteCode).toLowerCase()}`
                                                            }
                                                        >
                                                            <Icon iconNm={iconNm ?? writrUrl.siteCode}/>
                                                        </span>
                                                        <span className="apf-sns-name">
                                                            {codeNm ?? writrUrl.siteCode}
                                                        </span>
                                                    </a>
                                                );
                                            })}
                                        </div>
                                </Card>
                            )}

                            <Card className="apf-section">
                                <h2 className="apf-section-title">
                                    자기소개
                                </h2>
                                <div className="apf-description-layout">
                                    <div className="apf-description">
                                        {writrInfo.selfIntrcn}
                                    </div>
                                    <div className="apf-description-icon">
                                        <BsFlower1 />
                                    </div>
                                </div>
                            </Card>

                            <Card className="apf-section">
                                <h2 className="apf-section-title">
                                    작품 설명
                                </h2>
                                <div className="apf-description-layout">
                                    <div className="apf-description">
                                        {writrInfo.prdctDc}
                                    </div>
                                    <div className="apf-description-icon">
                                        <BsPalette />
                                    </div>
                                </div>
                            </Card>

                            <Card className="apf-section">
                                <div className="apf-section-header">
                                    <h2 className="apf-section-title">
                                        작품 활동 내역
                                    </h2>
                                    <button
                                        type="button"
                                        className="apf-view-all"
                                        onClick={onPrdctActAll}
                                    >
                                        전체보기
                                        <FiChevronRight/>
                                    </button>
                                </div>
                                {prdctActList.length > 0 ? (
                                    <div className="apf-timeline">
                                        {prdctActList.map((prdctAct) => (
                                            <div className="apf-timeline-item" key={`${prdctAct.prdctActNo}-${prdctAct.prdctSn}`}>
                                                <div className="apf-timeline-year">
                                                    {prdctAct.actBgnde.substring(0, 4)}
                                                </div>
                                                <div className="apf-timeline-marker">
                                                    <span className="apf-timeline-dot" />
                                                </div>
                                                <div className="apf-timeline-content">
                                                    <div className="apf-activity-info">
                                                        <div className="apf-activity-title">
                                                            <span>
                                                                {getCodeNm(actTyList, prdctAct.actTyCode)}
                                                            </span>
                                                            <span>
                                                                {prdctAct.actNm}
                                                            </span>
                                                        </div>
                                                        <div className="apf-activity-place">
                                                            {prdctAct.actPlace}
                                                        </div>
                                                    </div>
                                                    <div className="apf-activity-period">
                                                        {formatPeriod(prdctAct.actBgnde, prdctAct.actEndde)}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="apf-empty">
                                        등록된 작품 활동 내역이 없습니다.
                                    </div>
                                )}
                            </Card>

                            <Card className="apf-section apf-artwork-section">
                                <div className="apf-section-header">
                                    <h2 className="apf-section-title">
                                        작품 리스트
                                    </h2>
                                    <button
                                        type="button"
                                        className="apf-view-all"
                                        onClick={onPrdctAll}
                                    >
                                        전체보기
                                        <FiChevronRight/>
                                    </button>
                                </div>
                                {prdctListList.length > 0 ? (
                                    <div className="apf-artwork-list">
                                        {prdctListList.map((prdctList) => (
                                            <Card className="apf-artwork-card" key={`${prdctList.prdctListNo}-${prdctList.prdctNo}`}>
                                                <div className="apf-artwork-image-wrap">
                                                    <button
                                                        type="button"
                                                        className="apf-artwork-image-button"
                                                        aria-label={prdctList.sj}
                                                        onClick={() => onPrdctClick(prdctList)}
                                                    >
                                                        <Image
                                                            src={prdctFileDtlsList.find(prdctFileDtls => prdctFileDtls.fileNo === prdctList.prdctFileNo)?.fileUrl}
                                                            className="apf-artwork-image"
                                                            alt={prdctList.sj}
                                                            loading="lazy"
                                                        />
                                                    </button>
                                                    {user.mberNo !== mberNo && (
                                                        <button
                                                            type="button"
                                                            className={`apf-like-button ${prdctList.processDtlsNo !== null ? "active" : ""}`}
                                                            onClick={() => onPrdctLike(prdctList)}
                                                            aria-label="작품 좋아요"
                                                            aria-pressed="true"
                                                        >
                                                            <FaHeart />
                                                        </button>
                                                    )}
                                                </div>

                                                <button
                                                    type="button"
                                                    className="apf-artwork-info"
                                                    onClick={() => onPrdctClick()}
                                                >
                                                    <div className="apf-artwork-title">
                                                        {prdctList.sj}
                                                    </div>

                                                    <div>
                                                        {prdctList.mnfctYear}
                                                    </div>

                                                    <div>
                                                        {prdctList.matrl}
                                                    </div>

                                                    <div>
                                                        {prdctList.mgBegin} x {prdctList.mgEnd} {" "} {getCodeNm(unitList, prdctList.unitCode)}
                                                    </div>
                                                </button>
                                            </Card>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="apf-empty">
                                        등록된 작품 목록이 없습니다.
                                    </div>
                                )}
                            </Card>
                        </Modal.Body>
                    )}
            </Modal>
            {showPrdctModal && <ArtistPrdctDtls
                prdctListNo={seletedPrdctListNo}
                prdctNo={seletedPrdctNo}
                mberNo={seletedMberNo}
                show={showPrdctModal}
                onHide={() => setShowPrdctModal(false)}
            />}

            {showPrdctActModal && <ArtistPrdctActHistory
                mberNo={seletedMberNo}
                show={showPrdctActModal}
                onHide={() => setShowPrdctActModal(false)}
            />}

            {showPrdctAllModal && <ArtistPrdctAll
                mberNo={seletedMberNo}
                show={showPrdctAllModal}
                onHide={() => setShowPrdctAllModal(false)}
                onSaved={retrieveProfile}
            />}
        </>
    );
}