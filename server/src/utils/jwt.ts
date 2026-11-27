import jwt, { SignOptions } from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { IUserPayload } from '../types/index.js';

export const signToken = (payload: IUserPayload): string => {
  return jwt.sign(payload, ENV.JWT_SECRET, {
    expiresIn: ENV.JWT_EXPIRES_IN,
  } as SignOptions);
};

export const verifyToken = (token: string): IUserPayload => {
  return jwt.verify(token, ENV.JWT_SECRET) as IUserPayload;
};
