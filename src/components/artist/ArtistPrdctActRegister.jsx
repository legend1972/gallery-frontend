import { Button, Card, Col, Container, Form, Image, Modal, Row } from "react-bootstrap";
import * as Bs from "react-icons/bs";
import "./activity.css";
import { useEffect, useState } from "react";
import { useRef } from "react";
import api from "../../api/api";
import ImageUploadBox from "../common/ImageUploadBox";
import { FiMapPin } from "react-icons/fi";
import SectionTitle from "../common/SectionTitle";
import {validateImageFile} from "../../utils/fileUtils";
import {getCodeNm} from "../../utils/commonUtils";
import {formatDate, normalizeDate} from "../../utils/dateUtils";

/* ==========================================
    공통 상수
========================================== */
//신규 ID 생성
const createId = () => crypto.randomUUID();

//파일 상태
const FILE_STATUS = {
    UNCHANGED: "UNCHANGED",
    ADDED: "ADDED"
};

//기관주최 초기값
const createInstt = () => ({
    insttAuspcNo: "",
    sn: 0,
    prdctActNo: "",
    prdctSn: 0,
    mberNo: "",
    insttAuspcNm: "",
    roleCode: "",
    partcptnBgnde: "",
    partcptnEndde: "",
    insttAuspcIntrcn: "",
    reprsntFileNo: "",
    adres: "",
    telno: "",
    hmpg: "",
    image: null, //이미지 파일 내역 (단건)
    localId: createId(), //추가 (기관 주최 수정 중인지 여부 확인하기 위함)
});

//작품활동 초기값
const createPrdctAct = () => ({
    prdctActNo: "",
    prdctSn: 0,
    mberNo: "",
    actTyCode: "",
    actNm: "",
    actBgnde: "",
    actEndde: "",
    enddeUndcAt: false,
    actPlace: "",
    reprsntPrdctFileNo: "",
    actIntrcn: "",
    othbcAt: "Y",
    actTyFileNo: "",
});

//작품활동 수정 필드
const EDITABLE_FIELDS = [
    "actTyCode",
    "actNm",
    "actBgnde",
    "actEndde",
    "actPlace",
    "actIntrcn",
    "othbcAt"
];

//기관주최 수정 필드
const INSTT_FIELDS = [
    "insttAuspcNm",
    "roleCode",
    "partcptnBgnde",
    "partcptnEndde",
    "insttAuspcIntrcn",
    "adres",
    "telno",
    "hmpg"
];

const hasChanges = (obj) => Object.keys(obj).length > 0;

const fileIdentity = (item) => `${item.fileNo}:${item.sn}`;

const isSameImage = (a, b) => {
    if(!a && !b) return true;
    if(!a || !b) return false;

    // 새 파일이 선택되었다면 기존 이미지와 다름
    if (a.localFile || b.localFile) {
        return a.id === b.id &&
            a.localFile === b.localFile;
    }

    // 서버에 등록된 기존 파일 비교
    return a.fileNo === b.fileNo &&
        a.sn === b.sn;
}

/**
 * 작품활동등록
 */
export default function ArtistPrdctActRegister({prdctActNo = null, prdctSn = 0, mberNo = null, show, onHide, onSaved}) {

    /**
     * 등록 혹은 수정 여부
     * 작품활동번호가 있으면 수정. 그렇지 않으면 등록
     */
    const isUpdate = Boolean(prdctActNo);

    /*
     * 최초 서버 데이터를 저장한다.
     * 수정 시 원본과 현재값을 비교하는 용도다.
     */
    const originalRef = useRef(null);

    /********************************************************
     * 변수 선언
     ********************************************************/
    /**
     * 공통코드 및 공통코드 데이터 셋
     */
    //활동유형 공통코드 관련정보
    const actTy = useRef("ACT_TY");
    const [actTyList, setActTyList] = useState([]);

    //역활 공통코드 관련정보
    const role = useRef("ROLE");
    const [roleList, setRoleList] = useState([]);

    //이미지유형 공통코드 관련정보
    const imageTy = useRef("IMAGE_TY");
    const [imageTyList, setImageTyList] = useState([]);

    //이미지 유형
    const [selectedImageTy, setSelectedImageTy] = useState("");

    const [selectedImageId, setSelectedImageId] = useState(null);

    //기관 주최 수정 중인지 여부 확인
    const [editingInsttId, setEditingInsttId] = useState(null);
    /**
     * 초기화
     */
    //각 컨트롤 값 초기화
    //작품활동 내역
    const [prdctAct, setPrdctAct] = useState(createPrdctAct);

    /**
     * 작품활동 파일 DTO 및 기존 이미지 파일 혹은 선택 이미지 파일
     */
    const [reprsntPrdctFileDtls, setReprsntPrdctFileDtls] = useState(null); // 기존 작품활동 파일 DTO
    
    //기관주최 리스트
    const [insttAuspcOutDtoList, setInsttAuspcOutDtoList] = useState([]);

    /**
     * 작품활동의 활동유형 파일 리스트
     */
    const [actTyFileDtlsList, setActTyFileDtlsList] = useState([]);

    const [insttAuspcData, setInsttAuspcData] = useState(createInstt);
    /*
     * 생성한 이미지 미리보기 blob URL 목록.
     * 컴포넌트 종료 시 정리한다.
     */
    const blobUrlsRef = useRef(new Set());

    const registerBlob = (url) => {
        if (url?.startsWith("blob:")) {
            blobUrlsRef.current.add(url);
        }
    };

    /********************************************************
     * onChange 처리
     ********************************************************/
    /****************************
     * 작품활동
     ****************************/
    /**
     * 작품활동 변경 처리 (기간도 포함)
     */
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setPrdctAct((prev) => {
            if (name === "enddeUndcAt") {
                return {
                    ...prev,
                    enddeUndcAt: checked,
                    actEndde: checked ? "9999-12-31" : ""
                };
            }

            return {
                ...prev,
                [name]: type === "checkbox" ? checked : value
            };
        });
    };

    /**
     * 대표 작품 파일 변경 처리
     */
    const handlePrdctActReprsntFileChange = (e) => {
        const file = e.target.files?.[0];
        if(!file) return;

        if(!validateImageFile(file)) {
            e.target.value = "";
            return;
        }

        const image = createNewImage(file);

        registerBlob(image.preview);

        setReprsntPrdctFileDtls(image);

        e.target.value = "";
    };

    /****************************
     * 기관주최
     ****************************/
    /**
     * 기관주최 추가 전 변경 처리
     */
    const handleInsttAuspcChange = (e) => {
        const { name, value } = e.target;

        setInsttAuspcData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    /**
     * 관련 기관 / 주최 파일 변경 처리
     */
    const handleInsttAuspcReprsntFileChange = (e) => {
        const file = e.target.files?.[0];
        if(!file) return;

        if(!validateImageFile(file)) {
            e.target.value = "";
            return;
        }

        const image = createNewImage(file);
        
        registerBlob?.(image.preview);

        setInsttAuspcData((prev) => (
            {
                ...prev,
                image,
            }
        ))
    };

    /****************************
     * 작품활동 활동유형
     ****************************/
    /**
     * 이미지 유형별 파일 변경 처리
     */
    const handlePrdctActTyFileChange = (e) => {
        const selected = Array.from(e.target.files || []);
        const available = 10 - (actTyFileDtlsList.length);
        
        const valid = [];
        for (const file of selected) {
            if(!validateImageFile(file)) {
                continue;
            }

            valid.push(file);
        }

        if (valid.length > available) {
            alert(`이미지는 최대 ${10}장까지 가능합니다.`);
        }

        const added = valid
            .slice(0, Math.max(0, available))
            .map((file) => {
                const image = createNewImage(file, selectedImageTy);

                registerBlob?.(image.preview);

                return image;
            });

        if (added.length) {
            handleActTyImages(
                [...actTyFileDtlsList, ...added]
            );
        }

        e.target.value = "";
    };

    /********************************************************
     * onClick 처리
     ********************************************************/
    /****************************
     * 기관주최
     ****************************/
    /**
     * 관련 기간 / 주최 추가
     */
    const handleAddInstt = () => {
        if(!insttAuspcData.insttAuspcNm.trim()) {
            alert("관련 기관 / 주최명을 입력해 주세요.");
            return;
        }

        if(!insttAuspcData.roleCode) {
            alert("역할을 선택해 주세요.");
            return;
        }

        if(!insttAuspcData.partcptnBgnde || !insttAuspcData.partcptnEndde) {
            alert("참여 기간을 입력해 주세요.");
            return;
        }

        if(insttAuspcData.partcptnBgnde > insttAuspcData.partcptnEndde) {
            alert("참여 종료일은 시작일 이후여야 합니다.");
            return;
        }

        if(!insttAuspcData.image) {
            alert("관련 기관 이미지를 등록해 주세요.");
            return;
        }

        if(editingInsttId) {
            setInsttAuspcOutDtoList((prev) => 
                prev.map((item) => 
                    item.localId === editingInsttId ? {
                        ...insttAuspcData,
                        localId: editingInsttId
                    }: item
                )
            );
        } else {
            setInsttAuspcOutDtoList((prev) => [
                ...prev,
                {...insttAuspcData},
            ]);
        }

        setInsttAuspcData(createInstt());
        setEditingInsttId(null);
    };

    /**
     * 관련 기간 / 주최 추가 수정
     */
    const handleEditInstt = (insttAuspc) => {
        setInsttAuspcData({
            ...insttAuspc,
            image: insttAuspc.image ? {...insttAuspc.image} : null
        });

        setEditingInsttId(insttAuspc.localId);
    };

    /**
     * 관련 기간 / 주최 추가 삭제
     */
    const handleDeleteInstt = (insttAuspc) => {
        if(!window.confirm("관련 기관을 삭제하시겠습니까?")) return;

        setInsttAuspcOutDtoList((prev) => prev.filter((item) => item.localId != insttAuspc.localId));

        if(editingInsttId === insttAuspc.localId) {
            setInsttAuspcData(createInstt());
            setEditingInsttId(null);
        }
    };

    /****************************
     * 작품활동 활동유형
     ****************************/
    /**
     * 활동유형 이미지 삭제
     */
    const handleRemove = (id) => {
        // 기존 파일은 여기서 서버에서 삭제하지 않는다.
        // handleActTyImages(actTyFileDtlsList.filter((item) => item.id !== id));
        setActTyFileDtlsList((prev) =>
            prev.filter((item) => item.id !== id)
        );

        if (selectedImageId === id) {
            setSelectedImageId(null);
        }
    };

    const cancel = async () => {
        await onSaved?.();

        onHide?.();
    }

    const handleReplaceActTyImage = (id, e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!validateImageFile(file)) {
            e.target.value = "";
            return;
        }

        setActTyFileDtlsList((prev) =>
            prev.map((item) => {
                if (item.id !== id) {
                    return item;
                }

                const newImage = createNewImage(
                    file,
                    item.imageTyCode
                );

                registerBlob(newImage.preview);

                return newImage;
            })
        );

        // 교체 후 선택 상태 해제
        setSelectedImageId(null);

        e.target.value = "";
    };

    /**
     * 이미지 유형 변경
     */
    const handleImageTyChange = (imageTyCode) => {
        setSelectedImageTy(imageTyCode);

        if (!selectedImageId) return;

        setActTyFileDtlsList((prev) =>
            prev.map((item) =>
                item.id === selectedImageId
                    ? {
                        ...item,
                        imageTyCode
                    }
                    : item
            )
        );
    };

    /**
     * 이미지 선택
     */
    const handleSelectImage = (image) => {
        if (selectedImageId === image.id) {
            // 다시 클릭하면 선택 해제
            setSelectedImageId(null);
            return;
        }

        setSelectedImageId(image.id);
        setSelectedImageTy(image.imageTyCode);
    };


    /********************************************************
     * 공통 처리
     ********************************************************/
    /**
     * 신규 파일
     */
    const createNewImage = (localFile, imageTyCode = "") => ({
        id: createId(),
        fileNo: null,
        sn: null,
        imageTyCode,
        localFile,
        preview: URL.createObjectURL(localFile),
        status: FILE_STATUS.ADDED
    });

    /**
     * 서버에 저장된 기존 파일
     */
    const createExistingImage = (item) => {
        if(!item?.fileNo) return null;

        return {
            id: `${item.fileNo}-${item.sn}`,
            fileNo: item.fileNo,
            sn: item.sn,
            imageTyCode: item.imageTyCode ?? "",
            localFile: null,
            preview:
                item.fileUrl ??
                `/api/file/${item.fileNo}/${item.sn}`,
            status: FILE_STATUS.UNCHANGED
        }
    };

    /**
     * 추가 이미지 유형 관리
     */
    const handleActTyImages = (nextImages) => {
        setActTyFileDtlsList((prev) =>
            nextImages.map((image) => {
                const old = prev.find((item) => item.id === image.id);

                return {
                    ...image,
                    imageTyCode:
                        old?.imageTyCode ??
                        image.imageTyCode ??
                        selectedImageTy
                };
            })
        );
    };

    /**
     * 입력값 유효성 검사
     */
    const validateForm = () => {
        if(!prdctAct.actTyCode) {
            alert("활동 유형을 선택해 주세요.");
            return false;
        }

        if(!prdctAct.actNm.trim()) {
            alert("활동명을 입력해 주세요.");
            return false;
        }

        if(!prdctAct.actBgnde) {
            alert("활동 시작일을 입력해 주세요.");
            return false;
        }

        if(!prdctAct.actEndde) {
            alert("활동 종료일을 입력해 주세요.");
            return false;
        }

        if(prdctAct.actBgnde > prdctAct.actEndde) {
            alert("활동 종료일은 시작일 이후여야 합니다.");
            return false;
        }

        if(!prdctAct.actPlace.trim()) {
            alert("장소를 입력해 주세요.");
            return false;
        }

        if(editingInsttId) {
            alert("수정 중인 관련 기관 정보를 먼저 적용해 주세요.");
            return false;
        }

        if(actTyFileDtlsList.some((item) => !item.imageTyCode)) {
            alert("추가 이미지의 유형을 선택해 주세요.");
            return false;
        }
        
        return true;
    };

    /**
     * 수정 전 값과 수정 후 값 비교하여 수정된 값만 결과에 담도록 처리
     */
    const getChanges = (original, current, fields) => {
        const result = {};

        fields.forEach((key) => {
            if(original[key] !== current[key]) {
                result[key] = current[key];
            }
        });

        return result;
    };

    

    /**
     * 신규 등록 데이터 생성
     */
    const registPayLoad = () => {
        const files = [];

        const addFile = (file, trget, extra = {}) => {
            if(!file) return;

            files.push({
                fileKey: createId(),
                file,
                trget,
                ...extra,
            });
        };

        /**
         * 작품활동 대표 파일
         */
        if(reprsntPrdctFileDtls?.localFile) {
            addFile(
                reprsntPrdctFileDtls.localFile,
                "REPRESENTATIVE"
            );
        }

        /**
         * 기관주최 필드값 및 대표 이미지
         */
        const organizations = insttAuspcOutDtoList.map((item) => {
            const {localId, image, ...fields} = item;

            if(image?.localFile) {
                addFile(
                    image.localFile,
                    "ORGANIZATION",
                    {localId}
                );
            }

            return {...fields, localId};
        });

        /**
         * 작품활동 활동유형 파일
         */
        actTyFileDtlsList.forEach((image) => {
            addFile(
                image.localFile,
                "ACTIVITY_IMAGE",
                {imageTyCode: image.imageTyCode}
            )
        });

        return {
            metadata: {
                prdctActInDto: prdctAct, //작품활동
                insttAuspcInDtoList: organizations,  //기관주최
                fileDetailInDtoList: files.map(
                    ({file, ...info}) => info  //파일 외 정보
                )
            },
            files //파일 정보
        }
    };

    /**
     * 수정 시 변경된 데이터 추출
     */
    const changePayLoad = () => {
        const original = originalRef.current;

        if(!original) {
            throw new Error("수정 원본 데이터가 없습니다.");
        }

        //작품활동 변경 필드 추출
        const changedFields = getChanges(original.prdctAct, prdctAct, EDITABLE_FIELDS);

        //변경 전 기관주최 내역 localId 추가
        const oldInsttMap = new Map(
            original.insttAuspcOutDtoList.map((item) => [
                item.localId,
                item
            ])
        );

        //변경 후 기관주최 내역 localId 추가
        const currentInsttMap = new Map(
            insttAuspcOutDtoList.map((item) => [
                item.localId,
                item
            ])
        );

        const addedInstt = [];
        const updatedInstt = [];
        const deletedInstt = [];

        /**
         * 기관주최 내역 추가 및 변경 건 추출
         */
        for(const current of insttAuspcOutDtoList) {
            //변경 전 기관주최 추출
            const old = oldInsttMap.get(current.localId);

            //변경 후 기관주최 추출
            const {localId, image, ...fields} = current;

            //기관주최 추가
            if(!old) {
                addedInstt.push({
                    localId,
                    fields
                });

                continue;
            }

            //기관주최 변경 필드 추출
            const changed = getChanges(
                old,
                current,
                INSTT_FIELDS
            );

            //기관주최 변경
            if(hasChanges(changed)) {
                updatedInstt.push({
                    insttAuspcNo: current.insttAuspcNo,
                    sn: current.sn,
                    changedFields: changed
                });
            }
        }

        /**
         * 기관주최 내역 삭제 건 추출
         */
        for(const old of original.insttAuspcOutDtoList) {
            if(!currentInsttMap.has(old.localId)) {
                deletedInstt.push({
                    insttAuspcNo: old.insttAuspcNo,
                    sn: old.sn
                })
            }
        }

        const addFiles = [];
        const deleteFiles = [];

        //파일 추가
        const addFile = (file, trget, extra = {}) => {
            if(!file || !trget) return;

            addFiles.push({
                fileKey: createId(),
                file,
                trget,
                ...extra
            });
        };

        //파일 삭제
        const deleteFile = (image) => {
            if(!image?.fileNo) return;

            deleteFiles.push({
                fileNo: image.fileNo,
                sn: image.sn
            });
        }

        /**
         * 작품활동 이미지 파일
         */
        //작품활동 대표 이미지 파일 삭제
        const oldRepresentative = original.reprsntPrdctFileDtls;
        const newRepresentative = reprsntPrdctFileDtls ?? null;
        
        if(!isSameImage(oldRepresentative, newRepresentative)) {
            deleteFile(oldRepresentative);

            if(newRepresentative?.localFile) {
                addFile(
                    newRepresentative.localFile,
                    "REPRESENTATIVE"
                );
            }
        }

        /**
         * 활동유형 이미지 파일
         */
        //변경 전 활동유형 파일 내역 "fileNo:sn" 추가
        const oldImages = new Map(
            original.actTyFileDtlsList.map((item) => [
                fileIdentity(item),
                item
            ])
        );

        //변경 후 활동유형 파일 내역 "fileNo:sn" 추가
        const newImages = new Map(
            actTyFileDtlsList
                .filter((item) => item.fileNo)
                .map((item) => [
                    fileIdentity(item),
                    item
                ])
        )

        //활동유형 삭제 대상 건 추출
        for(const [key, old] of oldImages) {
            if(!newImages.has(key)) {
                deleteFile(old);
            }
        }
        
        const updatedImageMetadata = [];
        for(const image of actTyFileDtlsList) {
            //활동유형 추가 대상 건 추출
            if(image.localFile) {
                addFile(
                    image.localFile,
                    "ACTIVITY_IMAGE",
                    {
                        imageTyCode: image.imageTyCode
                    }
                );
            } else if(image.fileNo) {
                
                //활동유형의 이미지유형만 변경 건 추출
                const originalMeta = originalRef.current.actTyFileDtlsList.find(
                    (item) => item.fileNo === image.fileNo && item.sn === image.sn
                );

                if(originalMeta && originalMeta.imageTyCode !== image.imageTyCode) {
                    updatedImageMetadata.push({
                        fileNo: image.fileNo,
                        sn: image.sn,
                        imageTyCode: image.imageTyCode
                    });
                }
            }
        }

        const deletedInsttKeys = new Set(
            deletedInstt.map(
                (item) => `${item.insttAuspcNo}:${item.sn}`
            )
        );

        /**
         * 기간주최 
         */
        for(const current of insttAuspcOutDtoList) {
            const old = oldInsttMap.get(current.localId);

            //기관주최 파일 추가 건 추출
            if(!old) {
                if(current.image?.localFile) {
                    addFile(
                        current.image.localFile,
                        "ORGANIZATION",
                        {localId: current.localId}
                    )
                }

                continue;
            }

            //기관주최 파일 삭제 및 추가
            if(!isSameImage(old.image, current.image)) {
                deleteFile(old.image);

                if(current.image?.localFile) {
                    addFile(
                        current.image.localFile,
                        "ORGANIZATION",
                        {
                            insttAuspcNo: current.insttAuspcNo,
                            sn: current.sn
                        }
                    )
                }
            }
        }

        /*
         * 삭제되는 기관 소속 이미지에 대한
         * 정리는 서버에서 기관 삭제 로직과
         * 함께 처리하도록 한다.
         *
         * 따라서 deletedInsttKeys는 서버 구현 시
         * 중복 삭제 방지 기준으로 사용할 수 있다.
         */
        void deletedInsttKeys;

        const metadata = {
            prdctActNo: prdctAct.prdctActNo,
            prdctSn: prdctAct.prdctSn,
            prdctActInDto: changedFields, //작품활동
            aditInsttAuspcList: addedInstt, //기관주최추가
            changeInsttAuspcList: updatedInstt, //기관주최변경
            deleteInsttAuspcList: deletedInstt, //기관주최삭제
            deleteFiles, //삭제파일
            changeImageTyCode: updatedImageMetadata, //활동유형의 이미지유형만 변경
            fileDetailInDtoList: addFiles.map(
                ({file, ...info}) => info
            ) //추가파일 내역
        }

        const changed = hasChanges(changedFields) ||
                        addedInstt.length > 0 ||
                        updatedInstt.length > 0 ||
                        deletedInstt.length > 0 ||
                        deleteFiles.length > 0 ||
                        addFiles.length > 0 ||
                        updatedImageMetadata.length > 0;

        return {
            changed,
            metadata,
            files: addFiles
        }

    }

    /********************************************************
     * onSubmit (API 호출)
     ********************************************************/
    /****************************
     * 작품활동, 기관주최, 이미지 유형 처리
     ****************************/
    const handleSubmit = async (e) => {
        e.preventDefault();

        //유효성 검사
        if(!validateForm()) return;

        //등록 혹은 변경 payload
        const payload = isUpdate ? changePayLoad() : registPayLoad();

        //수정 건 변경 내역 확인
        if(isUpdate && !payload.changed) {
            alert("변경된 내용이 없습니다.");
            return;
        }

        const requestData = new FormData();

        //작품활동, 기관주최
        requestData.append("prdctActEtcBindingInDto",
            new Blob(
                [JSON.stringify(payload.metadata)],
                {
                    type: "application/json"
                }
            )
        );

        payload.files.forEach((item) => {
            // requestData.append(`files_${item.fileKey}`, item.file);
            requestData.append(item.fileKey, item.file);
        });

        try {
            let response;
            if(isUpdate) {
                /**
                 * 작품 활동 변경
                 */
                response = await api.put("/prdct/act/change", requestData);
            } else {
                /**
                 * 작품 활동 등록
                 */
                response = await api.post("/prdct/act/regist", requestData);
            }

            alert(response.data.message);
            await onSaved?.();

            onHide?.();
        } catch (error) {
            console.error(error);
            alert(error.response?.data?.message ?? "작품 활동 처리 중 오류가 발생했습니다.");
        }
    };

    /********************************************************
     * Hook 처리
     ********************************************************/
    /**
     * 이미지 미리보기 blob URL 목록 정리
     */
    useEffect(() => {
        return () => {
            blobUrlsRef.current.forEach((url) => {
                URL.revokeObjectURL(url);
            });

            blobUrlsRef.current.clear();
        };
    }, []);

    useEffect(() => {
        const retrieveActTy = async () => {
            try {
                const [actTyResponse, roleResponse, imageTyResponse] = await Promise.all([
                    api.get("/codes/" + actTy.current),
                    api.get("/codes/" + role.current),
                    api.get("/codes/" + imageTy.current)
                ]);

                setActTyList(actTyResponse.data?.data ?? []);
                setRoleList(roleResponse.data?.data ?? []);
                setImageTyList(imageTyResponse.data?.data ?? []);
                setSelectedImageTy(imageTyResponse.data?.data[0]?.code ?? "");
                
                if(isUpdate) {
                    const prdctActInDto = {
                        prdctActNo: prdctActNo,
                        prdctSn: prdctSn,
                        mberNo: mberNo
                    };

                    const prdctActEtcResponse = await api.post("/prdct/act/get", prdctActInDto);

                    const responseData = prdctActEtcResponse.data?.data ?? null;
                    const serverForm = {
                        ...createPrdctAct(),
                        ...responseData.prdctActOutDto,
                        actBgnde: normalizeDate(responseData.prdctActOutDto.actBgnde),
                        actEndde: normalizeDate(responseData.prdctActOutDto.actEndde),
                        enddeUndcAt:
                            normalizeDate(responseData.prdctActOutDto.actEndde) ===
                            "9999-12-31"
                    };

                    //작품활동
                    setPrdctAct(serverForm);

                    //작품활동의 대표작품이미지
                    setReprsntPrdctFileDtls(createExistingImage(responseData.reprsntPrdctFileDtls) ?? null);

                    //작품활동의 활동유형 리스트의 이미지
                    const actTyResponse = (responseData.actTyFileDtlsList ?? []).map(createExistingImage);
                    setActTyFileDtlsList(actTyResponse);

                    setSelectedImageTy(actTyResponse[0]?.imageTyCode ?? "");

                    const insttList = (responseData.insttAuspcOutDtoList ?? [])
                        .map((insttAuspcOutDto) => ({
                            ...createInstt(),
                            ...insttAuspcOutDto,
                            partcptnBgnde: normalizeDate(insttAuspcOutDto.partcptnBgnde),
                            partcptnEndde: normalizeDate(insttAuspcOutDto.partcptnEndde),
                            localId: `instt-${insttAuspcOutDto.insttAuspcNo}-${insttAuspcOutDto.sn}`,
                            image: insttAuspcOutDto.image ? createExistingImage(insttAuspcOutDto.image) : null
                        }));

                    //기관주최 리스트
                    setInsttAuspcOutDtoList(insttList);

                    //변경 전 데이터 보존
                    originalRef.current = {
                        prdctAct: structuredClone(serverForm),
                        reprsntPrdctFileDtls: createExistingImage(responseData.reprsntPrdctFileDtls),
                        actTyFileDtlsList: actTyResponse.map((prev) => ({...prev})),
                        insttAuspcOutDtoList: insttList.map((prev) => ({
                            ...prev,
                            image: prev.image ? {...prev.image} : null
                        })),
                    };
                }

                setInsttAuspcData(createInstt());
                setEditingInsttId(null);
            } catch (error) {
                console.error(error.response?.data?.message ?? "활동유형 조회 실패");

                setActTyList([]);
                setRoleList([]);
                setImageTyList([]);
                setPrdctAct(createPrdctAct());
                setReprsntPrdctFileDtls(null);
                setActTyFileDtlsList([]);
                setInsttAuspcOutDtoList([]);
                originalRef.current = null;
            }
        };

        retrieveActTy();
    }, [show, prdctActNo, isUpdate]);

    return (
        <>
            <Modal show={show} onHide={onHide} fullscreen className="artist-activity-modal">
                <Modal.Header className="activity-modal-header">
                    <div>
                        <Button type="button" className="activity-back-btn" variant="link" aria-label="뒤로가기" onClick={onHide}>
                            <Bs.BsChevronLeft/>
                        </Button>
                        <div className="activity-header-title">
                            <Modal.Title>작품 활동 {isUpdate ? "수정" : "등록"}</Modal.Title>
                            <p>작가의 전시, 수상, 레지던시 등 주요 활동을 등록해 주세요.</p>
                        </div>
                    </div>
                </Modal.Header>
                <Modal.Body className="activity-modal-body">
                    <Form className="activity-container" onSubmit={handleSubmit}>
                        <div className="activity-container">
                            { /* 기본 정보 */ }
                            <section>
                                <SectionTitle icon="bi-brush" number={`1. `} title="기본 정보"/>
                                <Row>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={3}>
                                                <Form.Label>활동 유형<em> *</em></Form.Label>
                                            </Col>
                                            <Col md={9}>
                                                <Form.Select name="actTyCode" value={prdctAct.actTyCode} onChange={handleChange}>
                                                    <option value="">
                                                        선택하세요.
                                                    </option>
                                                    {actTyList.map((actTy) => (
                                                        <option key={actTy.code} value={actTy.code}>
                                                            {actTy.codeNm}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                                <p className="form-hint">ex. 개인전, 단체전, 수상, 레지던시, 참여</p>
                                            </Col>
                                        </Row>
                                    </Col>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={3}>
                                                <Form.Label>활동명(제목)<em> *</em></Form.Label>
                                            </Col>
                                            <Col md={9}>
                                                <Form.Control type="text" id="actNm" name="actNm" value={prdctAct.actNm} onChange={handleChange} placeholder="활동명을 입력해 주세요." required></Form.Control>
                                                <p className="form-hint">ex. 빛이 머무는 곳</p>
                                            </Col>
                                        </Row>
                                    </Col>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={3}>
                                                <Form.Label>기간<em> *</em></Form.Label>
                                            </Col>
                                            <Col md={9}>
                                                <div className="activity-date-row">
                                                    <Form.Control type="date" id="actBgnde" name="actBgnde" value={prdctAct.actBgnde} onChange={handleChange} />
                                                    <span className="date-separator">~</span>
                                                    <Form.Control type="date" id="actEndde" name="actEndde" value={prdctAct.enddeUndcAt ? "" : prdctAct.actEndde} onChange={handleChange} min={prdctAct.actBgnde} disabled={prdctAct.enddeUndcAt} />
                                                    <Form.Check type="checkbox" id="enddeUndcAt" name="enddeUndcAt" label="종료일 미정" checked={prdctAct.enddeUndcAt} onChange={handleChange}/>
                                                </div>
                                            </Col>
                                        </Row>
                                    </Col>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={3}>
                                                <Form.Label>장소<em> *</em></Form.Label>
                                            </Col>
                                            <Col md={9}>
                                                <Form.Control type="text" id="actPlace" name="actPlace" value={prdctAct.actPlace} onChange={handleChange} placeholder="활동 장소" required />
                                            </Col>
                                        </Row>
                                    </Col>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={3}>
                                                <Form.Label>대표 작품 이미지</Form.Label>
                                            </Col>
                                            <Col md={9}>
                                                <ImageUploadBox
                                                    inputId="reprsntPrdctFileNo"
                                                    icon="bi-camera"
                                                    title="대표작품이미지"
                                                    desc={["JPG, PNG (권장 사이즈: 800x800px 이상)", "최대 5MB"]}
                                                    image={reprsntPrdctFileDtls?.localFile ?? ""}
                                                    existingFileUrl={reprsntPrdctFileDtls?.preview ?? ""} //서버에서 받은 파일 정보 (api/file/파일번호/순번)
                                                    fileNo={reprsntPrdctFileDtls?.fileNo ?? ""} //파일번호
                                                    onChange={handlePrdctActReprsntFileChange}
                                                />
                                                <p className="form-hint">* 대표 작품 이미지는 전시를 소개하는 썸네일로 사용됩니다.</p>
                                            </Col>
                                        </Row>
                                    </Col>
                                </Row>
                            </section>
                            { /* 활동 소개 */ }
                            <section>
                                <SectionTitle icon="bi-file-text" number={`2. `} title="활동 소개"/>
                                <div className="intro-wrap">
                                    <Form.Control
                                        as="textarea"
                                        maxLength={300}
                                        rows={4}
                                        id="actIntrcn"
                                        name="actIntrcn"
                                        value={prdctAct.actIntrcn}
                                        onChange={handleChange}
                                    />
                                    <span className="char-count">
                                        {
                                            prdctAct.actIntrcn.length
                                        }{" "}/ 300
                                    </span>
                                </div>
                            </section>
                            { /* 관련기관 / 주최 */ }
                            <section>
                                <SectionTitle icon="bi-building" number={`3. `} title="관련기관 / 주최"/>
                                <Row>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={3}>
                                                <Form.Label>관련기관 / 주최명<em> *</em></Form.Label>
                                            </Col>
                                            <Col md={5}>
                                                <Form.Control type="text" id="insttAuspcNm" name="insttAuspcNm" value={insttAuspcData.insttAuspcNm} placeholder="관련 기관명을 입력해 주세요." onChange={handleInsttAuspcChange}/>
                                            </Col>
                                            <Col md={1}>
                                                <Form.Label>역활<em> *</em></Form.Label>
                                            </Col>
                                            <Col md={3}>
                                                <Form.Select name="roleCode" value={insttAuspcData.roleCode} onChange={handleInsttAuspcChange}>
                                                    <option value="">
                                                        선택하세요.
                                                    </option>
                                                    {roleList.map((role) => (
                                                        <option key={role.code} value={role.code}>
                                                            {role.codeNm}
                                                        </option>
                                                    ))}
                                                </Form.Select>
                                            </Col>
                                        </Row>
                                    </Col>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={3}>
                                                <Form.Label>참여 기간<em> *</em></Form.Label>
                                            </Col>
                                            <Col md={9}>
                                                <div className="activity-date-row">
                                                    <Form.Control type="date" id="partcptnBgnde" name="partcptnBgnde" value={insttAuspcData.partcptnBgnde} onChange={handleInsttAuspcChange} />
                                                    <span className="date-separator">~</span>
                                                    <Form.Control type="date" id="partcptnEndde" name="partcptnEndde" value={insttAuspcData.partcptnEndde} onChange={handleInsttAuspcChange} min={insttAuspcData.partcptnBgnde}/>
                                                </div>
                                            </Col>
                                        </Row>
                                    </Col>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={3}>
                                                <Form.Label>소개</Form.Label>
                                            </Col>
                                            <Col md={9}>
                                                <div className="intro-wrap">
                                                    <Form.Control
                                                        as="textarea"
                                                        maxLength={200}
                                                        rows={3}
                                                        id="insttAuspcIntrcn"
                                                        name="insttAuspcIntrcn"
                                                        value={insttAuspcData.insttAuspcIntrcn}
                                                        onChange={handleInsttAuspcChange}
                                                    />
                                                    <span className="char-count">
                                                        {
                                                            insttAuspcData.insttAuspcIntrcn.length
                                                        } {" "} / 200
                                                    </span>
                                                </div>
                                            </Col>
                                        </Row>
                                    </Col>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={3}>
                                                <Form.Label>이미지<em> *</em></Form.Label>
                                            </Col>
                                            <Col md={9}>
                                                <ImageUploadBox
                                                    inputId="reprsntFileNo"
                                                    icon="bi-camera"
                                                    title="이미지"
                                                    desc={["JPG, PNG (권장 사이즈: 800x800px 이상)", "최대 5MB"]}
                                                    image={insttAuspcData?.image?.localFile ?? ""}
                                                    existingFileUrl={insttAuspcData?.image?.preview ?? ""} //서버에서 받은 파일 정보 (api/file/파일번호/순번)
                                                    fileNo={insttAuspcData?.image?.fileNo ?? ""} //파일번호
                                                    onChange={handleInsttAuspcReprsntFileChange}
                                                />
                                            </Col>
                                        </Row>
                                    </Col>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={3}>
                                                <Form.Label>주소</Form.Label>
                                            </Col>
                                            <Col md={9}>
                                                <div className="address-input-group">
                                                    <Form.Control type="text" id="adres" name="adres" value={insttAuspcData.adres} placeholder="주소" onChange={handleInsttAuspcChange}/>
                                                    <Button  type="button" variant="light" className="address-icon-btn" aria-label="주소 검색">
                                                        <FiMapPin />
                                                    </Button>

                                                </div>
                                            </Col>
                                        </Row>
                                    </Col>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={3}>
                                                <Form.Label>연락처</Form.Label>
                                            </Col>
                                            <Col md={9}>
                                                <Form.Control type="text" id="telno" name="telno" value={insttAuspcData.telno} placeholder="연락처" onChange={handleInsttAuspcChange}/>
                                            </Col>
                                        </Row>
                                    </Col>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={3}>
                                                <Form.Label>홈페이지</Form.Label>
                                            </Col>
                                            <Col md={3}>
                                                <Form.Control type="text" id="hmpg" name="hmpg" value={insttAuspcData.hmpg} placeholder="홈페이지" onChange={handleInsttAuspcChange}/>
                                            </Col>
                                        </Row>
                                    </Col>
                                    <Col xs={12}>
                                        <Button type="button" variant="outline-primary" className="add-button" onClick={handleAddInstt}><Bs.BsPlusLg />{editingInsttId ? "관련 기간 / 주최 추가 수정 완료" : "관련 기관 / 주최 추가"}</Button>
                                    </Col>
                                </Row>
                            </section>
                            
                            {/* 등록된 관련 기관 / 주최 */}
                            <section className="activity-org-section">
                                <SectionTitle
                                    icon="bi-buildings"
                                    number="4. "
                                    title={`등록된 관련 기관 / 주최 (${insttAuspcOutDtoList.length})`}
                                />

                                {insttAuspcOutDtoList.length === 0 ? (
                                    <div className="activity-empty">
                                        등록된 관련 기관 / 주최가 없습니다.
                                    </div>
                                ) : (
                                    <div className="activity-org-list">
                                        {insttAuspcOutDtoList.map((insttAuspcOutDto) => (
                                            <div
                                                key={insttAuspcOutDto.localId}
                                                className="activity-org-item"
                                            >
                                                {/* 기관 대표 이미지 */}
                                                <div className="activity-org-image-wrap">
                                                    {insttAuspcOutDto.image?.preview ? (
                                                        <Image
                                                            src={insttAuspcOutDto.image.preview}
                                                            alt={insttAuspcOutDto.insttAuspcNm}
                                                            className="activity-org-image"
                                                        />
                                                    ) : (
                                                        <div className="activity-org-no-image">
                                                            <Bs.BsImage />
                                                        </div>
                                                    )}
                                                </div>

                                                {/* 기관 정보 */}
                                                <div className="activity-org-info">
                                                    <div className="activity-org-heading">
                                                        <strong className="activity-org-name">
                                                            {insttAuspcOutDto.insttAuspcNm}
                                                        </strong>

                                                        <span className="activity-role-badge">
                                                            {getCodeNm(
                                                                roleList,
                                                                insttAuspcOutDto.roleCode
                                                            )}
                                                        </span>
                                                    </div>

                                                    {/* 기관 소개 */}
                                                    {insttAuspcOutDto.insttAuspcIntrcn && (
                                                        <p className="activity-org-description">
                                                            {insttAuspcOutDto.insttAuspcIntrcn}
                                                        </p>
                                                    )}

                                                    {/* 참여 기간 */}
                                                    <div className="activity-org-period">
                                                        <Bs.BsCalendar3 />

                                                        <span>
                                                            {formatDate(insttAuspcOutDto.partcptnBgnde)}
                                                            {" ~ "}
                                                            {formatDate(insttAuspcOutDto.partcptnEndde)}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* 수정 및 삭제 버튼 */}
                                                <div className="activity-org-actions">
                                                    <Button
                                                        type="button"
                                                        variant="light"
                                                        className="activity-org-edit-btn"
                                                        onClick={() =>
                                                            handleEditInstt(insttAuspcOutDto)
                                                        }
                                                    >
                                                        <Bs.BsPencil />
                                                        <span>정보 수정</span>
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        variant="light"
                                                        className="activity-org-delete-btn"
                                                        aria-label={`${insttAuspcOutDto.insttAuspcNm} 삭제`}
                                                        onClick={() =>
                                                            handleDeleteInstt(insttAuspcOutDto)
                                                        }
                                                    >
                                                        <Bs.BsTrash />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>

                            { /* 이미지 (선택) */ }
                            <section>
                                <SectionTitle icon="bi-images" number={`5. `} title="이미지 (선택)" />
                                <p className="form-hint">활동 유형에 맞는 이미지를 등록해 주세요. (최대 10장까지 등록 가능)</p>
                                <Row>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={2}>
                                                <Form.Label>이미지 유형<em> *</em></Form.Label>
                                            </Col>
                                            <Col md={10}>
                                                <div className="activity-image-categories">
                                                    {imageTyList.map((imageTy) => (
                                                        <button key={imageTy.code} type="button" className={
                                                            selectedImageTy === imageTy.code
                                                                ? "category active"
                                                                : "category"
                                                            }
                                                            onClick={() =>
                                                                handleImageTyChange(imageTy.code)
                                                            }>
                                                            {imageTy.codeNm}

                                                            {selectedImageTy === imageTy.code && (
                                                                <Bs.BsCheckCircleFill
                                                                    className="ms-2"
                                                                />
                                                            )}
                                                        </button>
                                                    ))}
                                                    
                                                </div>
                                            </Col>
                                        </Row>
                                    </Col>
                                    <Col xs={12}>
                                        <Row>
                                            {actTyFileDtlsList && (actTyFileDtlsList.map((actTyFileDtls) => (
                                                <Col key={actTyFileDtls.id} md={3} className="mb-3">
                                                    <div
                                                        className={
                                                            selectedImageId === actTyFileDtls.id ? "activity-image-item selected" : "activity-image-item"
                                                        }
                                                    >
                                                        {/* 이미지 선택 버튼 */}
                                                        <button
                                                            type="button"
                                                            className="activity-image-select-btn"
                                                            onClick={() =>
                                                                handleSelectImage(actTyFileDtls)
                                                            }
                                                        >
                                                            {selectedImageId === actTyFileDtls.id
                                                                ? <Bs.BsCheckCircleFill />
                                                                : <Bs.BsCircle />}

                                                            <span>
                                                                {getCodeNm(
                                                                    imageTyList,
                                                                    actTyFileDtls.imageTyCode
                                                                )}
                                                            </span>
                                                        </button>

                                                        <ImageUploadBox
                                                            inputId={`file-${actTyFileDtls.id}`}
                                                            icon="bi-camera"
                                                            title="이미지 변경"
                                                            desc={["JPG, PNG (권장 사이즈: 800x800px 이상)", "최대 5MB"]}
                                                            image={actTyFileDtls.localFile ?? ""}
                                                            existingFileUrl={actTyFileDtls.preview ?? ""} //서버에서 받은 파일 정보 (api/file/파일번호/순번)
                                                            fileNo={actTyFileDtls.fileNo ?? ""} //파일번호
                                                            onChange={(e) => handleReplaceActTyImage(actTyFileDtls.id, e)}
                                                        />

                                                        <button
                                                            type="button"
                                                            className="image-delete"
                                                            aria-label="이미지 제거"
                                                            onClick={() => handleRemove(actTyFileDtls.id)}
                                                        >
                                                            <Bs.BsX />
                                                        </button>
                                                    </div>
                                                </Col>
                                            )))}

                                            {actTyFileDtlsList.length < 10 && (
                                                <Col md={3}>
                                                    <ImageUploadBox
                                                        inputId="actTyNewImage"
                                                        icon="bi-camera"
                                                        title="이미지"
                                                        desc={["JPG, PNG (권장 사이즈: 800x800px 이상)", "최대 5MB"]}
                                                        image={actTyFileDtlsList?.localFile ?? null}
                                                        existingFileUrl={actTyFileDtlsList?.fileUrl ?? ""} //서버에서 받은 파일 정보 (api/file/파일번호/순번)
                                                        fileNo={actTyFileDtlsList?.fileNo ?? ""} //파일번호
                                                        onChange={handlePrdctActTyFileChange}
                                                    />
                                                </Col>
                                            )}
                                        </Row>
                                        
                                    </Col>
                                </Row>
                            </section>
                            { /* 공개 설정 */ }
                            <section>
                                <SectionTitle icon="bi-eye" number={`6. `} title="공개 설정"/>
                                <Row>
                                    <Col xs={12}>
                                        <Row>
                                            <Col md={3}>
                                                <Form.Label>공개 여부</Form.Label>
                                            </Col>
                                            <Col md={9}>
                                                <Row>
                                                    <Col>
                                                        <Form.Check type="radio" id="public-y" name="othbcAt" label="공개" value="Y" checked={prdctAct.othbcAt === "Y"} onChange={handleChange} />
                                                        <p className="form-hint radio-hint">프로필과 작품 활동 내역에 공개됩니다.</p>
                                                        <Form.Check type="radio" id="public-n" name="othbcAt" label="비공개" value="N" checked={prdctAct.othbcAt === "N"} onChange={handleChange} />
                                                        <p className="form-hint radio-hint">나에게만 보이며 공개되지 않습니다.</p>
                                                    </Col>
                                                </Row>
                                            </Col>
                                        </Row>
                                    </Col>
                                </Row>
                            </section>
                            <div className="activity-bottom-buttons">
                                <Button type="button" variant="outline-primary" onClick={() => cancel()}>취소</Button>
                                <Button type="submit" variant="primary" >{isUpdate ? "수정하기" : "등록하기"}</Button>
                            </div>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>
        </>
    );
}