import * as React from "react";
import { GridProps, TextFieldProps } from "@aws-amplify/ui-react";
import { CryptoData } from "./graphql/types";
export declare type EscapeHatchProps = {
    [elementHierarchy: string]: Record<string, unknown>;
} | null;
export declare type VariantValues = {
    [key: string]: string;
};
export declare type Variant = {
    variantValues: VariantValues;
    overrides: EscapeHatchProps;
};
export declare type ValidationResponse = {
    hasError: boolean;
    errorMessage?: string;
};
export declare type ValidationFunction<T> = (value: T, validationResponse: ValidationResponse) => ValidationResponse | Promise<ValidationResponse>;
export declare type CryptoDataUpdateFormInputValues = {
    coinId?: string;
    symbol?: string;
    name?: string;
    currentPrice?: number;
    priceChange24h?: number;
    marketCap?: number;
    lastUpdated?: string;
};
export declare type CryptoDataUpdateFormValidationValues = {
    coinId?: ValidationFunction<string>;
    symbol?: ValidationFunction<string>;
    name?: ValidationFunction<string>;
    currentPrice?: ValidationFunction<number>;
    priceChange24h?: ValidationFunction<number>;
    marketCap?: ValidationFunction<number>;
    lastUpdated?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type CryptoDataUpdateFormOverridesProps = {
    CryptoDataUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    coinId?: PrimitiveOverrideProps<TextFieldProps>;
    symbol?: PrimitiveOverrideProps<TextFieldProps>;
    name?: PrimitiveOverrideProps<TextFieldProps>;
    currentPrice?: PrimitiveOverrideProps<TextFieldProps>;
    priceChange24h?: PrimitiveOverrideProps<TextFieldProps>;
    marketCap?: PrimitiveOverrideProps<TextFieldProps>;
    lastUpdated?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type CryptoDataUpdateFormProps = React.PropsWithChildren<{
    overrides?: CryptoDataUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    cryptoData?: CryptoData;
    onSubmit?: (fields: CryptoDataUpdateFormInputValues) => CryptoDataUpdateFormInputValues;
    onSuccess?: (fields: CryptoDataUpdateFormInputValues) => void;
    onError?: (fields: CryptoDataUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: CryptoDataUpdateFormInputValues) => CryptoDataUpdateFormInputValues;
    onValidate?: CryptoDataUpdateFormValidationValues;
} & React.CSSProperties>;
export default function CryptoDataUpdateForm(props: CryptoDataUpdateFormProps): React.ReactElement;
