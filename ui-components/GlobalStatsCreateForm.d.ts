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
export declare type GlobalStatsCreateFormInputValues = {
    id?: string;
    snekBurned?: number;
    coDispensed?: number;
    totalNewUsers?: number;
    totalPlatformCO?: number;
    dailyPlatformClicks?: number;
    lastUpdated?: string;
};
export declare type GlobalStatsCreateFormValidationValues = {
    id?: ValidationFunction<string>;
    snekBurned?: ValidationFunction<number>;
    coDispensed?: ValidationFunction<number>;
    totalNewUsers?: ValidationFunction<number>;
    totalPlatformCO?: ValidationFunction<number>;
    dailyPlatformClicks?: ValidationFunction<number>;
    lastUpdated?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type GlobalStatsCreateFormOverridesProps = {
    GlobalStatsCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    id?: PrimitiveOverrideProps<TextFieldProps>;
    snekBurned?: PrimitiveOverrideProps<TextFieldProps>;
    coDispensed?: PrimitiveOverrideProps<TextFieldProps>;
    totalNewUsers?: PrimitiveOverrideProps<TextFieldProps>;
    totalPlatformCO?: PrimitiveOverrideProps<TextFieldProps>;
    dailyPlatformClicks?: PrimitiveOverrideProps<TextFieldProps>;
    lastUpdated?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type GlobalStatsCreateFormProps = React.PropsWithChildren<{
    overrides?: GlobalStatsCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: GlobalStatsCreateFormInputValues) => GlobalStatsCreateFormInputValues;
    onSuccess?: (fields: GlobalStatsCreateFormInputValues) => void;
    onError?: (fields: GlobalStatsCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: GlobalStatsCreateFormInputValues) => GlobalStatsCreateFormInputValues;
    onValidate?: GlobalStatsCreateFormValidationValues;
} & React.CSSProperties>;
export default function GlobalStatsCreateForm(props: GlobalStatsCreateFormProps): React.ReactElement;
