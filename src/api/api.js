import axios from "axios";

const api = axios.create({
    baseURL: "/api",
    withCredentials: true
});


/* 세션 만료 이벤트 제외 API */
const SESSION_EXCLUDE_URLS = [
    "/member/me",
    "/member/login",
    "/member/logout",
    "/role/routes"
];

api.interceptors.response.use(

    response => response,

    error => {

        /* AbortController 요청 취소 */
        if (
            axios.isCancel(error) ||
            error.code === "ERR_CANCELED"
        ) {
            return Promise.reject(error);
        }

        const status = error.response?.status;

        const code = error.response?.data?.code;

        const message = error.response?.data?.message;

        const requestUrl =
            error.config?.url?.split("?")[0] ?? "";


        /* 세션 만료 */
        if (
            status === 401 &&
            code === "SESSION_EXPIRED" &&
            !SESSION_EXCLUDE_URLS.includes(requestUrl)
        ) {

            console.log(
                "인증이 필요하거나 세션이 만료되었습니다."
            );

            window.dispatchEvent(
                new CustomEvent("sessionExpired", {
                    detail: {
                        message
                    }
                })
            );
        }

        return Promise.reject(error);
    }
);

export default api;