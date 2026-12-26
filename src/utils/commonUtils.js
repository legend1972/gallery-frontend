export const getCodeNm = (list, code) => list.find((item) => item.code === code)?.codeNm ?? code;

export const formatCount = (count) => {

    const value = Number(count ?? 0);

    if (value >= 1000000) {
        return `${(value / 1000000).toFixed(1)
            .replace(/\.0$/, "")}M`;
    }

    if (value >= 1000) {
        return `${(value / 1000).toFixed(1)
            .replace(/\.0$/, "")}K`;
    }

    return value.toLocaleString();
};

export const getSafeUrl = (url) => {

    try {

        const parsed = new URL(url);

        return ["http:", "https:"].includes(parsed.protocol)
            ? parsed.href
            : null;

    } catch {
        return null;
    }
};