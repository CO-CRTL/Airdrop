import * as React from "react";
import { GridProps, TextFieldProps } from "@aws-amplify/ui-react";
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
export declare type CryptoDataCreateFormInputValues = {
    coinId?: string;
    symbol?: string;
    name?: string;
    currentPrice?: number;
    priceChange24h?: number;
    marketCap?: number;
    lastUpdated?: string;
};
export declare type CryptoDataCreateFormValidationValues = {
    coinId?: ValidationFunction<string>;
    symbol?: ValidationFunction<string>;
    name?: ValidationFunction<string>;
    currentPrice?: ValidationFunction<number>;
    priceChange24h?: ValidationFunction<number>;
    marketCap?: ValidationFunction<number>;
    lastUpdated?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type CryptoDataCreateFormOverridesProps = {
    CryptoDataCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    coinId?: PrimitiveOverrideProps<TextFieldProps>;
    symbol?: PrimitiveOverrideProps<TextFieldProps>;
    name?: PrimitiveOverrideProps<TextFieldProps>;
    currentPrice?: PrimitiveOverrideProps<TextFieldProps>;
    priceChange24h?: PrimitiveOverrideProps<TextFieldProps>;
    marketCap?: PrimitiveOverrideProps<TextFieldProps>;
    lastUpdated?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type CryptoDataCreateFormProps = React.PropsWithChildren<{
    overrides?: CryptoDataCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: CryptoDataCreateFormInputValues) => CryptoDataCreateFormInputValues;
    onSuccess?: (fields: CryptoDataCreateFormInputValues) => void;
    onError?: (fields: CryptoDataCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: CryptoDataCreateFormInputValues) => CryptoDataCreateFormInputValues;
    onValidate?: CryptoDataCreateFormValidationValues;
} & React.CSSProperties>;
export default function CryptoDataCreateForm(props: CryptoDataCreateFormProps): React.ReactElement;
