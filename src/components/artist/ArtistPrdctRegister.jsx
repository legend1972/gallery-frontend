
import { useEffect, useRef, useState } from "react";
import {
    Alert,
    Button,
    Col,
    Form,
    Modal,
    Row
} from "react-bootstrap";
import { BsChevronLeft } from "react-icons/bs";
import {
    FiEye,
    FiFileText,
    FiLayers,
    FiMaximize2,
    FiStar,
    FiTag,
    FiX
} from "react-icons/fi";

import api from "../../api/api";
import ImageUploadBox from "../common/ImageUploadBox";
import Icon from "../common/Icon";
import YearPicker from "../common/YearPicker";
import AccordionRow from "../common/AccordionRow";
import { validateImageFile } from "../../utils/fileUtils";

import "./ArtistPrdctRegister.css";

const initialize = {
    prdctListNo: "",
    prdctNo: "",
    mberNo: "",
    registDt: "",
    prdctFileNo: "",
    sj: "",
    mnfctYear: "",
    ctgryCode: "",
    mgBegin: "",
    mgEnd: "",
    unitCode: "",
    mnfctTechnic: "",
    matrl: "",
    mgDc: "",
    prdctDc: "",
    tagNo: "",
    othbcAt: "Y",
    reprsntAt: "N",
    useAt: ""
};

export default function ArtistPrdctRegister({
    prdctListNo = null,
    prdctNo = null,
    mberNo = null,
    show,
    onHide,
    onSaved
}) {

    // prdctListNo = "PLN000000012";
    // prdctNo = "PDN000000012";
    // mberNo = "WRN000000014";
    const isUpdate = Boolean(prdctListNo);

    /* ========================================
        공통 코드
    ======================================== */

    const ctgry = useRef("CTGRY");
    const stype = useRef("STYPE");
    const unit = useRef("UNIT");

    const [ctgryList, setCtgryList] = useState([]);
    const [stypeList, setStypeList] = useState([]);
    const [unitList, setUnitList] = useState([]);

    /* ========================================
        작품 정보
    ======================================== */

    const [prdctList, setPrdctList] = useState(initialize);

    const [tagList, setTagList] = useState([]);
    const [tagInput, setTagInput] = useState("");

    const [styles, setStyles] = useState([]);
    const [styleNm, setStyleNm] = useState("");

    const [openSections, setOpenSections] = useState([]);

    const [message, setMessage] = useState("");

    /* ========================================
        파일 관련
    ======================================== */

    const [prdctFileNo, setPrdctFileNo] = useState(null);
    const [prdctServerFileNo, setPrdctServerFileNo] = useState(null);
    const [prdctLocalFileNo, setPrdctLocalFileNo] = useState(null);

    /* ========================================
        등록 상태
        기존 저장 로직과 연결
    ======================================== */

    const [submitting, setSubmitting] = useState(false);

    /* ========================================
        입력값 변경
    ======================================== */

    const handleChange = (name, value) => {
        setPrdctList((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    /* ========================================
        이미지 변경
    ======================================== */

    const handleFileNo = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!validateImageFile(file)) {
            e.target.value = "";
            return;
        }

        setPrdctLocalFileNo(file);
    };

    /* ========================================
        태그 삭제
    ======================================== */

    const tagChange = (value) => {
        setTagList((prev) =>
            prev.filter((item) => item !== value)
        );
    };

    /* ========================================
        스타일 선택 및 해제
    ======================================== */

    const toggleStype = (code, codeNm) => {
        const trimmedCodeNm = codeNm?.trim();

        if (!trimmedCodeNm) return;

        setStyles((prev) => {

            const exists = prev.some(
                (style) => style.codeNm === trimmedCodeNm
            );

            if (exists) {
                return prev.filter(
                    (style) =>
                        style.codeNm !== trimmedCodeNm
                );
            }

            if (prev.length >= 10) {
                return prev;
            }

            return [
                ...prev,
                {
                    code,
                    codeNm: trimmedCodeNm
                }
            ];
        });
    };

    /* ========================================
        직접 스타일 추가
    ======================================== */

    const addStyles = () => {
        const inputStyles = styleNm
            .split(/[,\n]/)
            .map((value) => value.trim())
            .filter(Boolean);

        if (inputStyles.length === 0) return;

        setStyles((prev) => {
            const exists = new Set(
                prev.map((item) => item.codeNm)
            );

            const newStyles = [
                ...new Set(inputStyles)
            ].filter((item) => !exists.has(item));

            const remaining = 10 - prev.length;

            if (remaining <= 0) {
                return prev;
            }

            return [
                ...prev,
                ...newStyles
                    .slice(0, remaining)
                    .map((item) => ({
                        code: "",
                        codeNm: item
                    }))
            ];
        });

        setStyleNm("");
    };

    /* ========================================
        태그 추가
    ======================================== */

    const addTags = () => {
        const tags = tagInput
            .split(/[,\n]/)
            .map((value) =>
                value.trim().replace(/^#/, "")
            )
            .filter(Boolean);

        if (tags.length === 0) return;

        setTagList((prev) => [
            ...new Set([...prev, ...tags])
        ]);

        setTagInput("");
    };

    /* ========================================
        아코디언 열기 / 닫기
    ======================================== */

    const toggleSection = (key) => {
        setOpenSections((prev) =>
            prev.includes(key)
                ? prev.filter((item) => item !== key)
                : [...prev, key]
        );
    };

    /* ========================================
        취소
    ======================================== */

    const cancel = async () => {
        await onSaved?.();

        onHide?.();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if(!isUpdate && !prdctLocalFileNo) {
            alert("대표 작품 등록하지 않았습니다. 확인히세요.");
            return;
        }

        if(!prdctList.sj.trim()) {
            alert("작품 제목을 입력하지 않았습니다. 확인히세요.");
            return;
        }

        if(!isUpdate && !prdctList.mnfctYear) {
            alert("제작 연도 선택하지 않았습니다. 확인히세요.");
            return;
        }

        if(!isUpdate && !prdctList.ctgryCode) {
            alert("작품 카테고리 선택하지 않았습니다. 확인히세요.");
            return;
        }

        if(!prdctList.mgBegin) {
            alert("가로 크기를 입력하지 않았습니다. 확인히세요.");
            return;
        }

        if(!prdctList.mgEnd) {
            alert("세로 크기를 입력하지 않았습니다. 확인히세요.");
            return;
        }

        if(!prdctList.unitCode) {
            alert("단위 코드를 선택하지 않았습니다. 확인히세요.");
            return;
        }

        const beginValue = Number(prdctList.mgBegin);
        if(!Number.isFinite(beginValue) ||
            beginValue < 0.01 ||
            beginValue > 9999999.999
        ) {
            alert("가로 크기를 0.01 이상 9,999,999.999 이하의 값을 입력하세요.");
            return;
        }

        const endValue = Number(prdctList.mgEnd);
        if(!Number.isFinite(endValue) ||
            endValue < 0.01 ||
            endValue > 9999999.999
        ) {
            alert("세로 크기를 0.01 이상 9,999,999.999 이하의 값을 입력하세요.");
            return;
        }

        const prdctListEtcBindingInDto = {
            prdctListInDto: prdctList,
            styleList: styles,
            tagList: tagList
        };

        const requestData = new FormData();

        requestData.append("prdctListEtcBindingInDto",
            new Blob(
                [JSON.stringify(prdctListEtcBindingInDto)],
                {
                    type: "application/json"
                }
            )
        );

        if(prdctLocalFileNo) {
            // console.log("prdctLocalFileNo: ", prdctLocalFileNo);
            requestData.append("files", prdctLocalFileNo);
        }

        try {
            let response;
            if(isUpdate) {
                response = await api.post("/prdct/list/change", requestData);
            } else {
                /**
                 * 작품목록 등록
                 */
                response = await api.post("/prdct/list/regist", requestData);
            }

            if(!response.data?.data) {
                setMessage({type: "danger", text: response.data?.message ?? "선택할 수 있는 대표 작품 최대"});

                return;
            }
            
            await onSaved?.();

            onHide?.();
        } catch (error) {
            console.error(error);
            // alert(error.response?.data?.message ?? "작품목록 처리에 실패했습니다.");
            setMessage({type: "danger", text: error.response?.data?.message ?? "작품목록 처리에 실패했습니다."});
        }
    };

    /* ========================================
        모달 열릴 때 초기화
    ======================================== */

    useEffect(() => {
        if (!show) return;

        setOpenSections([]);
        setTagInput("");
        setStyleNm("");

        setPrdctLocalFileNo(null);
        setPrdctServerFileNo(null);
        setPrdctFileNo(null);

        if (!isUpdate) {
            setPrdctList({ ...initialize });
            setStyles([]);
            setTagList([]);
        }

    }, [show, isUpdate, prdctListNo, prdctNo]);

    /* ========================================
        코드 및 수정 데이터 조회
    ======================================== */

    useEffect(() => {
        if (!show) return;

        let cancelled = false;

        const retrieve = async () => {

            try {
                const [
                    ctgryResponse,
                    stypeResponse,
                    unitResponse
                ] = await Promise.all([
                    api.get("/codes/" + ctgry.current),
                    api.get("/codes/" + stype.current),
                    api.get("/codes/" + unit.current)
                ]);

                if (cancelled) return;

                setCtgryList(
                    ctgryResponse.data?.data ?? []
                );

                setStypeList(
                    stypeResponse.data?.data ?? []
                );

                setUnitList(
                    unitResponse.data?.data ?? []
                );

            } catch (error) {
                if (cancelled) return;

                console.error(
                    error.response?.data?.message ??
                    "코드 정보 조회 실패"
                );

                setCtgryList([]);
                setStypeList([]);
                setUnitList([]);
            }

            if (!isUpdate) return;

            const prdctListInDto = {
                prdctListNo: prdctListNo,
                prdctNo: prdctNo,
                mberNo: mberNo
            };

            try {
                const response = await api.post(
                    "/prdct/list/get",
                    prdctListInDto
                );

                if (cancelled) return;

                const data = response?.data?.data ?? {};

                /* 작품 기본 정보 */
                setPrdctList({
                    ...initialize,
                    ...(data.prdctListOutDto ?? {})
                });

                /* 작품 스타일 */
                const prdctStyle =
                    data.prdctStyleOutDtoList ?? [];

                setStyles(
                    prdctStyle.map((item) => ({
                        code: item.styleCode ?? "",
                        codeNm:
                            item.cstmrStyleNm ??
                            stypeList.find(
                                (code) =>
                                    code.code === item.styleCode
                            )?.codeNm ??
                            ""
                    }))
                );

                /* 작품 태그 */
                const tags = data.tagOutDtoList ?? [];

                setTagList(
                    tags
                        .map((item) => item.tagNm)
                        .filter(Boolean)
                );

                /* 작품 이미지 */
                const fileInfo =
                    data.prdctFileNo ?? null;

                setPrdctFileNo(fileInfo);

                setPrdctServerFileNo(
                    fileInfo?.fileUrl ?? null
                );

                setPrdctLocalFileNo(null);

            } catch (error) {
                if (cancelled) return;

                console.error(
                    error.response?.data?.message ??
                    "작품 목록 조회 실패"
                );

                setPrdctList({ ...initialize });
                setStyles([]);
                setTagList([]);

                setPrdctFileNo(null);
                setPrdctServerFileNo(null);
                setPrdctLocalFileNo(null);
            }
        };

        retrieve();

        return () => {
            cancelled = true;
        };

    }, [
        show,
        isUpdate,
        prdctListNo,
        prdctNo
    ]);

    /* ========================================
        화면
    ======================================== */

    return (
        <Modal
            show={show}
            onHide={onHide}
            fullscreen
            className="awr-page"
        >
            {/* 헤더 */}
            <Modal.Header className="awr-header">

                <Button
                    type="button"
                    variant="link"
                    className="awr-back"
                    aria-label="뒤로가기"
                    onClick={cancel}
                >
                    <BsChevronLeft />
                </Button>

                <div className="awr-header-content">
                    <Modal.Title>
                        작품 {isUpdate ? "수정" : "추가"}
                    </Modal.Title>

                    <p>
                        프로필 등록에 추가할 작품을 등록해 주세요.
                    </p>
                </div>

            </Modal.Header>

            {/* 본문: 스크롤 가능 */}
            <Modal.Body className="awr-body">

                <Form
                    className="awr-form"
                    id="awr-form"
                    onSubmit={handleSubmit}
                >
                    <section className="awr-main-panel">

                        <Row>

                            {/* 대표 이미지 */}
                            <Col xs={12}>
                                <Row className="awr-field">
                                    <Col md={3}>
                                        <Form.Label className="awr-label">
                                            대표 이미지
                                            <em className="awr-required">*</em>
                                        </Form.Label>
                                    </Col>

                                    <Col md={9}>
                                        <ImageUploadBox
                                            inputId="prdctFileNo"
                                            icon="bi-camera"
                                            title="작품 이미지"
                                            desc={[
                                                "JPG, PNG (권장 사이즈: 800x800px 이상)",
                                                "최대 5MB"
                                            ]}
                                            image={prdctLocalFileNo}
                                            existingFileUrl={
                                                prdctServerFileNo ?? ""
                                            }
                                            fileNo={
                                                prdctFileNo?.fileNo ?? ""
                                            }
                                            onChange={handleFileNo}
                                        />
                                    </Col>
                                </Row>
                            </Col>

                            {/* 작품 제목 */}
                            <Col xs={12}>
                                <Row className="awr-field">
                                    <Col md={3}>
                                        <Form.Label
                                            htmlFor="sj"
                                            className="awr-label"
                                        >
                                            작품 제목
                                            <em className="awr-required">*</em>
                                        </Form.Label>
                                    </Col>

                                    <Col md={9}>
                                        <div className="awr-counted-control">
                                            <Form.Control
                                                type="text"
                                                id="sj"
                                                name="sj"
                                                value={prdctList.sj ?? ""}
                                                maxLength={50}
                                                placeholder="작품 제목을 입력해 주세요."
                                                onChange={(e) =>
                                                    handleChange(
                                                        "sj",
                                                        e.target.value
                                                    )
                                                }
                                            />

                                            <span>
                                                {(prdctList.sj ?? "").length} / 50
                                            </span>
                                        </div>
                                    </Col>
                                </Row>
                            </Col>

                            {/* 제작 연도 */}
                            <Col xs={12}>
                                <Row className="awr-field">
                                    <Col md={3}>
                                        <Form.Label className="awr-label">
                                            제작 연도
                                            <em className="awr-required">*</em>
                                        </Form.Label>
                                    </Col>

                                    <Col md={9}>
                                        <YearPicker
                                            value={prdctList.mnfctYear ?? ""}
                                            onChange={(value) =>
                                                handleChange(
                                                    "mnfctYear",
                                                    value
                                                )
                                            }
                                        />
                                    </Col>
                                </Row>
                            </Col>

                            {/* 작품 카테고리 */}
                            <Col xs={12}>
                                <Row className="awr-field">
                                    <Col md={3}>
                                        <Form.Label className="awr-label">
                                            작품 카테고리
                                            <em className="awr-required">*</em>
                                        </Form.Label>
                                    </Col>

                                    <Col md={9}>
                                        <div className="awr-category-grid">
                                            {ctgryList.map(
                                                ({ code, codeNm, rm }) => (
                                                    <button
                                                        key={code}
                                                        type="button"
                                                        className={`awr-category ${
                                                            prdctList.ctgryCode === code
                                                                ? "selected"
                                                                : ""
                                                        }`}
                                                        aria-pressed={
                                                            prdctList.ctgryCode === code
                                                        }
                                                        onClick={() =>
                                                            handleChange(
                                                                "ctgryCode",
                                                                code
                                                            )
                                                        }
                                                    >
                                                        <Icon iconNm={rm} />
                                                        <span>{codeNm}</span>
                                                    </button>
                                                )
                                            )}
                                        </div>
                                    </Col>
                                </Row>
                            </Col>

                            {/* 작품 스타일 */}
                            <Col xs={12}>
                                <div className="awr-field awr-style-field">

                                    <Form.Label className="awr-label">
                                        작품 스타일
                                        <small>(선택)</small>
                                    </Form.Label>

                                    <p className="awr-helper">
                                        추천 스타일을 선택하거나 직접 입력할 수 있습니다.
                                    </p>

                                    <strong className="awr-subtitle">
                                        1. 추천 스타일 선택
                                    </strong>

                                    <div className="awr-style-chip-list">
                                        {stypeList.map(({ code, codeNm }) => (
                                            <button
                                                key={code}
                                                type="button"
                                                className={`awr-style-chip ${
                                                    styles.some(
                                                        (style) =>
                                                            style.codeNm === codeNm
                                                    )
                                                        ? "selected"
                                                        : ""
                                                }`}
                                                onClick={() =>
                                                    toggleStype(code, codeNm)
                                                }
                                            >
                                                {codeNm}
                                            </button>
                                        ))}
                                    </div>

                                    <strong className="awr-subtitle">
                                        2. 직접 스타일 추가
                                    </strong>

                                    <div className="awr-inline-input">
                                        <Form.Control
                                            type="text"
                                            maxLength={100}
                                            value={styleNm}
                                            placeholder="새로운 스타일을 입력하세요."
                                            onChange={(e) =>
                                                setStyleNm(e.target.value)
                                            }
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") {
                                                    e.preventDefault();
                                                    addStyles();
                                                }
                                            }}
                                        />

                                        <button
                                            type="button"
                                            onClick={addStyles}
                                        >
                                            추가
                                        </button>
                                    </div>

                                    <p className="awr-helper">
                                        여러 개 입력 시 Enter 또는 쉼표(,)로 구분해 주세요.
                                    </p>

                                    <Form.Label className="awr-label awr-selected-title">
                                        선택된 스타일
                                        <small>(최대 10개)</small>
                                    </Form.Label>

                                    <div className="awr-selected-list">
                                        {styles.length === 0 && (
                                            <span className="awr-helper">
                                                선택된 스타일이 없습니다.
                                            </span>
                                        )}

                                        {styles.map(({ code, codeNm }) => (
                                            <button
                                                key={codeNm}
                                                type="button"
                                                className="awr-selected-chip"
                                                title={`${codeNm} 삭제`}
                                                onClick={() =>
                                                    toggleStype(code, codeNm)
                                                }
                                            >
                                                {codeNm}
                                                <FiX />
                                            </button>
                                        ))}
                                    </div>

                                </div>
                            </Col>

                        </Row>

                    </section>

                    {/* =================================
                        추가 작품 정보
                    ================================= */}

                    <section
                        className="awr-accordion"
                        aria-label="추가 작품 정보"
                    >

                        {/* 작품 설명 */}
                        <AccordionRow
                            id="prdctDc"
                            title="작품 설명"
                            Icon={FiFileText}
                            open={openSections.includes("prdctDc")}
                            onToggle={toggleSection}
                        >
                            <textarea
                                rows={5}
                                maxLength={500}
                                value={prdctList.prdctDc ?? ""}
                                placeholder="작품에 대한 설명을 입력해 주세요."
                                onChange={(e) =>
                                    handleChange(
                                        "prdctDc",
                                        e.target.value
                                    )
                                }
                            />

                            <p className="awr-char-count">
                                {(prdctList.prdctDc ?? "").length} / 500
                            </p>
                        </AccordionRow>

                        {/* 작품 태그 */}
                        <AccordionRow
                            id="tags"
                            title="작품 태그"
                            Icon={FiTag}
                            open={openSections.includes("tags")}
                            onToggle={toggleSection}
                        >
                            <div className="awr-tag-list">
                                {tagList.map((tag) => (
                                    <button
                                        key={tag}
                                        type="button"
                                        className="awr-tag-chip"
                                        onClick={() => tagChange(tag)}
                                    >
                                        #{tag}
                                        <FiX />
                                    </button>
                                ))}
                            </div>

                            <div className="awr-inline-input">
                                <input
                                    type="text"
                                    value={tagInput}
                                    maxLength={100}
                                    placeholder="태그 입력 (쉼표로 구분)"
                                    onChange={(e) =>
                                        setTagInput(e.target.value)
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            addTags();
                                        }
                                    }}
                                />

                                <button
                                    type="button"
                                    onClick={addTags}
                                >
                                    추가
                                </button>
                            </div>
                        </AccordionRow>

                        {/* 크기 */}
                        <AccordionRow
                            id="size"
                            title="크기"
                            Icon={FiMaximize2}
                            required
                            open={openSections.includes("size")}
                            onToggle={toggleSection}
                        >
                            <div className="awr-size-inputs">
                                <input
                                    type="number"
                                    inputMode="decimal"
                                    // min="0.01"
                                    // step="any"
                                    placeholder="가로"
                                    value={prdctList.mgBegin ?? ""}
                                    onChange={(e) =>
                                        handleChange(
                                            "mgBegin",
                                            e.target.value
                                        )
                                    }
                                />

                                <span>×</span>

                                <input
                                    type="number"
                                    min="0.01"
                                    step="any"
                                    placeholder="세로"
                                    value={prdctList.mgEnd ?? ""}
                                    onChange={(e) =>
                                        handleChange(
                                            "mgEnd",
                                            e.target.value
                                        )
                                    }
                                />

                                <select
                                    value={prdctList.unitCode ?? ""}
                                    onChange={(e) =>
                                        handleChange(
                                            "unitCode",
                                            e.target.value
                                        )
                                    }
                                >
                                    <option value="">
                                        단위 선택
                                    </option>

                                    {unitList.map(({ code, codeNm }) => (
                                        <option key={code} value={code}>
                                            {codeNm}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </AccordionRow>

                        {/* 기타 정보 */}
                        <AccordionRow
                            id="others"
                            title="기타 정보"
                            Icon={FiLayers}
                            open={openSections.includes("others")}
                            onToggle={toggleSection}
                        >
                            <div className="awr-other-grid">
                                <label>
                                    제작기법 (선택)
                                    <input
                                        type="text"
                                        maxLength={50}
                                        value={prdctList.mnfctTechnic ?? ""}
                                        placeholder="캔버스에 유채"
                                        onChange={(e) =>
                                            handleChange(
                                                "mnfctTechnic",
                                                e.target.value
                                            )
                                        }
                                    />
                                </label>

                                <label>
                                    재료 (선택)
                                    <input
                                        type="text"
                                        maxLength={50}
                                        value={prdctList.matrl ?? ""}
                                        placeholder="유화물감, 캔버스"
                                        onChange={(e) =>
                                            handleChange(
                                                "matrl",
                                                e.target.value
                                            )
                                        }
                                    />
                                </label>
                            </div>

                            <label className="awr-other-long">
                                크기 설명 (선택)
                                <input
                                    type="text"
                                    maxLength={200}
                                    value={prdctList.mgDc ?? ""}
                                    placeholder="작품 크기에 대한 설명"
                                    onChange={(e) =>
                                        handleChange(
                                            "mgDc",
                                            e.target.value
                                        )
                                    }
                                />
                            </label>

                            <p className="awr-char-count">
                                {(prdctList.mgDc ?? "").length} / 200
                            </p>
                        </AccordionRow>

                        {/* 공개 설정 */}
                        <AccordionRow
                            id="othbcAt"
                            title="공개 설정"
                            Icon={FiEye}
                            open={openSections.includes("othbcAt")}
                            onToggle={toggleSection}
                        >
                            <div className="awr-visibility-options">
                                <label>
                                    <input
                                        type="radio"
                                        name="othbcAt"
                                        checked={
                                            prdctList.othbcAt === "Y"
                                        }
                                        onChange={() =>
                                            handleChange("othbcAt", "Y")
                                        }
                                    />
                                    <span>
                                        <strong>전체 공개</strong>
                                        <small>
                                            모든 사람이 작품을 볼 수 있습니다.
                                        </small>
                                    </span>
                                </label>

                                <label>
                                    <input
                                        type="radio"
                                        name="othbcAt"
                                        checked={
                                            prdctList.othbcAt === "N"
                                        }
                                        onChange={() =>
                                            handleChange("othbcAt", "N")
                                        }
                                    />
                                    <span>
                                        <strong>비공개</strong>
                                        <small>
                                            나만 작품을 볼 수 있습니다.
                                        </small>
                                    </span>
                                </label>
                            </div>
                        </AccordionRow>

                        {/* 대표 작품 설정 */}
                        <div className="awr-accordion-item awr-featured">
                            <span className="awr-accordion-label">
                                <FiStar />
                                대표 작품으로 설정
                            </span>

                            <label className="awr-switch">
                                <input
                                    type="checkbox"
                                    checked={
                                        prdctList.reprsntAt === "Y"
                                    }
                                    onChange={(e) =>
                                        handleChange(
                                            "reprsntAt",
                                            e.target.checked ? "Y" : "N"
                                        )
                                    }
                                    aria-label="대표 작품으로 설정"
                                />

                                <span className="awr-switch-track" />
                            </label>
                        </div>

                    </section>

                    {message.text&&<Alert variant={message.type} className="mt-4 mb-0 py-2 text-center">{message.text}</Alert>}
                    <div className="awr-notice">
                        ⓘ 추가 후 프로필 등록 화면의 작품 목록에 추가됩니다.
                    </div>

                </Form>

            </Modal.Body>

            {/* 하단 고정 Footer */}
            <Modal.Footer className="awr-footer">

                <Button
                    type="button"
                    className="awr-cancel"
                    disabled={submitting}
                    onClick={cancel}
                >
                    취소
                </Button>

                <Button
                    type="submit"
                    form="awr-form"
                    className="awr-submit"
                    disabled={submitting}
                >
                    {submitting
                        ? "등록 중..."
                        : isUpdate
                            ? "수정"
                            : "추가"
                    }
                </Button>

            </Modal.Footer>

        </Modal>
    );
}
