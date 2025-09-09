import * as React from "react";
import { GridProps, TextFieldProps } from "@aws-amplify/ui-react";
import { GlobalStats } from "./graphql/types";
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
export declare type GlobalStatsUpdateFormInputValues = {
    id?: string;
    snekBurned?: number;
    coDispensed?: number;
    totalNewUsers?: number;
    totalPlatformCO?: number;
    dailyPlatformClicks?: number;
    lastUpdated?: string;
};
export declare type GlobalStatsUpdateFormValidationValues = {
    id?: ValidationFunction<string>;
    snekBurned?: ValidationFunction<number>;
    coDispensed?: ValidationFunction<number>;
    totalNewUsers?: ValidationFunction<number>;
    totalPlatformCO?: ValidationFunction<number>;
    dailyPlatformClicks?: ValidationFunction<number>;
    lastUpdated?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type GlobalStatsUpdateFormOverridesProps = {
    GlobalStatsUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    id?: PrimitiveOverrideProps<TextFieldProps>;
    snekBurned?: PrimitiveOverrideProps<TextFieldProps>;
    coDispensed?: PrimitiveOverrideProps<TextFieldProps>;
    totalNewUsers?: PrimitiveOverrideProps<TextFieldProps>;
    totalPlatformCO?: PrimitiveOverrideProps<TextFieldProps>;
    dailyPlatformClicks?: PrimitiveOverrideProps<TextFieldProps>;
    lastUpdated?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type GlobalStatsUpdateFormProps = React.PropsWithChildren<{
    overrides?: GlobalStatsUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    globalStats?: GlobalStats;
    onSubmit?: (fields: GlobalStatsUpdateFormInputValues) => GlobalStatsUpdateFormInputValues;
    onSuccess?: (fields: GlobalStatsUpdateFormInputValues) => void;
    onError?: (fields: GlobalStatsUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: GlobalStatsUpdateFormInputValues) => GlobalStatsUpdateFormInputValues;
    onValidate?: GlobalStatsUpdateFormValidationValues;
} & React.CSSProperties>;
export default function GlobalStatsUpdateForm(props: GlobalStatsUpdateFormProps): React.ReactElement;
