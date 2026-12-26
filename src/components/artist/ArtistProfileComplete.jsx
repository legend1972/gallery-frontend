import { Button, Card, Col, Container, Image, Row } from "react-bootstrap";
import "./ArtistProfileComplete.css";
import { FiAlertCircle, FiCheck, FiLink2, FiMapPin } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";

import api from "../../api/api";
import ArtistProfile from "./ArtistProfile";
import { FaMapMarkedAlt } from "react-icons/fa";

export default function ArtistProfileComplete() {
    const navigate = useNavigate();
    const act = useRef("ACT");

    const [actList, setActList] = useState([]);
    const [writrInfo, setWritrInfo] = useState(null);
    const [writrFileDtls, setWritrFileDtls] = useState(null);
    const [prdctFileDtlsList, setPrdctFileDtlsList] = useState([]);
    const [writrUrl, setWritrUrl] = useState(null);
    
    const [showProfileModal, setShowProfileModal] = useState(false);

    const [seletedMberNo, setSelectedMberNo] = useState(null);

    const handleDetail = (mberNo) => {
        setSelectedMberNo(mberNo);
        setShowProfileModal(true);
    };

    useEffect(() => {
        const retrieve = async () => {
            try {
                const [actListResponse, profileResponse] = await Promise.all([
                    api.get("/codes/" + act.current),
                    api.get("/artist/profile/get")
                ]);

                const data = profileResponse.data?.data;

                setActList(actListResponse.data?.data ?? []);
                setWritrInfo(data?.writrInfoOutDto ?? null);
                setWritrFileDtls(data?.writrFileDtlsOutDto ?? null);
                setPrdctFileDtlsList(data?.prdctFileDtlsOutDtoList ?? []);
                setWritrUrl(data?.writrUrlOutDto ?? null);

            } catch (error) {
                console.error(error?.response?.data?.message ?? "프로필 완료 시 작가정보 및 작품 리스트 제공 실패");
                setActList([]);
                setWritrInfo(null);
                setWritrFileDtls(null);
                setPrdctFileDtlsList([]);
                setWritrUrl(null);
            }
        }

        retrieve();
    }, []);

    /**
     * 홈으로 이동
     */
    const handleHome = () => {
        navigate("/");
    };

    return (
        <div>
            <Container fluid className="profile-complete-page">
                <div className="complete-result">
                    <div className="complete-check-area">
                        <span className="confetti c1"/>
                        <span className="confetti c2"/>
                        <span className="confetti c3"/>
                        <span className="confetti c4"/>
                        <span className="confetti c5"/>
                        <span className="confetti c6"/>

                        <div className="complete-check-circle">
                            <FiCheck/>
                        </div>
                    </div>
                    <h2>
                        프로필 등록이
                        <br/>
                        완료되었습니다.
                    </h2>
                    <p>
                        작가님의 프로필이 성공적으로 등록되었습니다.
                    </p>
                </div>
                {writrInfo && (
                    <Card>
                        <Card.Body>
                            <Row>
                                <Col>
                                    <Image
                                        src={writrFileDtls?.fileUrl}
                                        alt="작가 사진"
                                        fluid
                                        roundedCircle
                                        className="complete-profile-image"/>
                                </Col>
                                <Col>
                                    <h3>{writrInfo?.nm ?? ""}</h3>
                                    <div>{actList.find((act) => act.code === writrInfo?.actCode)?.codeNm ?? writrInfo?.actCode}</div>
                                    <div>
                                        {writrInfo.actArea && (
                                            <div>
                                                <FaMapMarkedAlt/>
                                                <span>
                                                    {" "}{writrInfo?.actArea ?? ""}
                                                </span>
                                            </div>
                                        )}
                                        {writrUrl && (
                                            <div>
                                                <FiLink2/>
                                                <span>
                                                    {" "}{writrUrl.url}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </Col>
                            </Row>
                            <br/>
                            <Row>
                                {prdctFileDtlsList.length === 0 ? (
                                    <Col>
                                        <div className="complete-empty-artwork">
                                            <FiAlertCircle size={36} />

                                            <p>
                                                등록된 작품이 없습니다.
                                            </p>
                                        </div>
                                    </Col>
                                ) : (
                                    <>
                                        {prdctFileDtlsList.map((item) => (
                                            <Col key={`${item.fileNo}-${item.sn}`}>
                                                <Image
                                                    src={item.fileUrl}
                                                    alt="대표 작품"
                                                    fluid
                                                />
                                            </Col>
                                        ))}
                                    </>
                                )}
                            </Row>
                            <Button type="button" variant="outline-primary" className="profile-preview-button" onClick={() => handleDetail(writrInfo?.mberNo)}>프로필 미리보기</Button>
                        </Card.Body>
                    </Card>
                )}
                <button type="button" className="home-button" onClick={handleHome}>홈으로 이동</button>

                {showProfileModal && <ArtistProfile
                    show={showProfileModal}
                    onHide={() => setShowProfileModal(false)}
                    mberNo={seletedMberNo}
                />}
            </Container>
        </div>
    );
}