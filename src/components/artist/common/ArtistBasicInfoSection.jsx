import { Col, Form, Row } from "react-bootstrap";
import SectionTitle from "../../common/SectionTitle";
import "./ArtistBasicInfoSection.css";
import { useState } from "react";

export default function ArtistBasicInfoSection({formData, handleChange, activityTypeList, genreList = [], genres = [], setGenres, num}) {
    const [showGenreList, setShowGenreList] = useState(false);

    const handleGenreSelect = (code) => {
        if (
            genres.includes(code)
        ) {
            return;
        }

        if (
            genres.length >= 3
        ) {
            alert("주요 장르는 최대 3개까지 선택할 수 있습니다.");
            return;
        }

        setGenres((prev) => [
            ...prev,
            code
        ]);
    };

    const handleGenreRemove = (code) => {
        setGenres((prev) =>
            prev.filter(
                (item) => item !== code
            )
        );
    };

    return (
            <section className="form-section">
                    <SectionTitle icon="bi-person" number={`${num}. `} title="기본 정보"/>
                    <Row className="g-4">
                        <Col xs={12}>
                            <Row>
                                <Col md={3}>
                                    <Form.Label htmlFor="nm">이름(예술가명)<em className="abs-required"> *</em></Form.Label>
                                </Col>
                                <Col md={9}>
                                    <Form.Control type="text" id="nm" name="nm" value={formData.nm} onChange={handleChange} placeholder="예) Kim Hayeon, 하연, Hayeon Kim 등"></Form.Control>
                                </Col>
                            </Row>
                        </Col>
                        <Col xs={12}>
                            <Row>
                                <Form.Group>
                                    <Col md={3}>
                                        <Form.Label>직업/활동명<em className="abs-required"> *</em></Form.Label>
                                    </Col>
                                    <Col md={9}>
                                        <Form.Select name="actCode" value={formData.actCode} onChange={handleChange}>
                                            <option value="">
                                                작업/활동명을 선택해 주세요.
                                            </option>
                                            {activityTypeList.map((item) => {
                                                return (
                                                        <option key={item.code} value={item.code}>
                                                            {item.codeNm}
                                                        </option>
                                                )
                                            })}
                                        </Form.Select>
                                    </Col>
                                </Form.Group>
                            </Row>
                        </Col>
                        <Col xs={12}>
                            <Row>
                                <Col md={3}>
                                    <Form.Label htmlFor="actArea">활동 지역</Form.Label>
                                </Col>
                                <Col md={9}>
                                    <Form.Control type="text" id="actArea" name="actArea" value={formData.actArea} onChange={handleChange} placeholder="예) 서울, 부산, 경기도 성남시 등"></Form.Control>
                                </Col>
                            </Row>
                        </Col>
                        {genreList.length > 0 && (
                            <div className="genre-field">
                                <label className="genre-label">
                                    주요 장르 (최대 3개 선택)
                                </label>
                                <div
                                    className="genre-select-box"
                                    onClick={() =>
                                        setShowGenreList((prev) => !prev)
                                    }
                                >
                                    <div className="genre-chip-area">
                                        {genres.length === 0 ? (
                                            <span className="genre-placeholder">
                                                주요 장르를 선택해주세요.
                                            </span>
                                        ) : (
                                            genres.map((code) => {
                                                const genreInfo =
                                                    genreList.find(
                                                        (genre) =>
                                                            genre.code === code
                                                    );
                                                return (
                                                    <span
                                                        key={code}
                                                        className="genre-chip"
                                                        onClick={(e) =>
                                                            e.stopPropagation()
                                                        }
                                                    >
                                                        {genreInfo?.codeNm ?? code}

                                                        <button
                                                            type="button"
                                                            className="genre-chip-remove"
                                                            onClick={(e) => {
                                                                e.stopPropagation();

                                                                handleGenreRemove(
                                                                    code
                                                                );
                                                            }}
                                                        >
                                                            ×
                                                        </button>
                                                    </span>
                                                );
                                            })

                                        )}

                                    </div>

                                    <span
                                        className={
                                            showGenreList
                                                ? "genre-arrow open"
                                                : "genre-arrow"
                                        }
                                    >
                                        ▼
                                    </span>
                                </div>
                                {showGenreList && (
                                    <div className="genre-dropdown">
                                        {genreList.map((genre) => {
                                            const selected =
                                                genres.includes(
                                                    genre.code
                                                );
                                            const disabled =
                                                !selected &&
                                                genres.length >= 3;
                                            return (
                                                <button
                                                    key={genre.code}
                                                    type="button"
                                                    className={`
                                                        genre-option
                                                        ${selected ? "selected" : ""}
                                                        ${disabled ? "disabled" : ""}
                                                    `}
                                                    disabled={disabled}
                                                    onClick={() => {
                                                        if (selected) {
                                                            handleGenreRemove(
                                                                genre.code
                                                            );
                                                        } else {
                                                            handleGenreSelect(
                                                                genre.code
                                                            );
                                                        }
                                                    }}
                                                >
                                                    <span>
                                                        {genre.codeNm}
                                                    </span>
                                                    {selected && (
                                                        <span className="genre-option-check">
                                                            ✓
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                        <Col xs={12}>
                            <Row>
                                <Col md={3}>
                                    <Form.Label htmlFor="telno">연락처</Form.Label>
                                </Col>
                                <Col md={9}>
                                    <Form.Control type="text" id="telno" name="telno" value={formData.telno} onChange={handleChange} placeholder="예) 010-1234-5678"></Form.Control>
                                </Col>
                            </Row>
                        </Col>
                        <Col xs={12}>
                            <Row>
                                <Col md={3}>
                                    <Form.Label htmlFor="selfIntrcn">자기 소개<em className="abs-required"> *</em></Form.Label>
                                </Col>
                                <Col md={9}>
                                    <div className="textarea-wrapper">
                                        <Form.Control as="textarea" rows={5} maxLength={500} id="selfIntrcn" name="selfIntrcn" value={formData.selfIntrcn} onChange={handleChange} placeholder="자신을 대표할 수 있는 한 줄 소개를 입력해 주세요. (최대 500자)"></Form.Control>
                                        <div className="text-count">
                                            {
                                                formData.selfIntrcn.length
                                            }{" "}
                                            / 500
                                        </div>
                                    </div>
                                </Col>
                            </Row>
                        </Col>
                    </Row>
                </section>
    );
}