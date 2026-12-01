declare function route(
    name?: string,
    params?: Record<string, unknown> | (string | number)[] | string | number,
    absolute?: boolean
): string;
