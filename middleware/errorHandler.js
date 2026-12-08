class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

const asyncHandler = (handler) => (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
};

const errorHandler = (error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'El cuerpo JSON no es válido' });
    }

    if (error.code === '23505') {
        return res.status(409).json({ error: 'El registro ya existe' });
    }

    if (error.code === '23503' || error.code === '23514') {
        return res.status(400).json({ error: 'Los datos no cumplen las referencias o restricciones requeridas' });
    }

    const status = error.status || 500;
    if (status >= 500) {
        console.error(error);
    }

    return res.status(status).json({
        error: status >= 500 ? 'Error interno del servidor' : error.message
    });
};

module.exports = { HttpError, asyncHandler, errorHandler };
