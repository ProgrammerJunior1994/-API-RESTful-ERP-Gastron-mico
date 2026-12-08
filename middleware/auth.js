const jwt = require('jsonwebtoken');
const { HttpError } = require('./errorHandler');

const authenticate = (req, res, next) => {
    const authorization = req.get('authorization');
    const [scheme, token] = authorization ? authorization.split(' ') : [];

    if (scheme !== 'Bearer' || !token) {
        return next(new HttpError(401, 'Se requiere un token Bearer'));
    }

    if (!process.env.JWT_SECRET) {
        return next(new HttpError(500, 'JWT_SECRET no está configurado'));
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
        return next();
    } catch (error) {
        if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
            return next(new HttpError(401, 'Token inválido o expirado'));
        }
        return next(error);
    }
};

const authorize = (...roles) => (req, res, next) => {
    if (!req.user) {
        return next(new HttpError(401, 'Autenticación requerida'));
    }
    if (!roles.includes(req.user.role)) {
        return next(new HttpError(403, 'No tienes permisos para realizar esta acción'));
    }
    return next();
};

module.exports = { authenticate, authorize };
