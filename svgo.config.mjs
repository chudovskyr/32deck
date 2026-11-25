export default {
    plugins: [
        {
            name: 'preset-default',
            params: {
                overrides: {
                    cleanupIds: false,
                    removeUselessDefs: false,
                    removeHiddenElems: false,
                    removeViewBox: false,
                },
            },
        },
    ],
};
