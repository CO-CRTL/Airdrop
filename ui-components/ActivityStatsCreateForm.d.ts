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
export declare type ActivityStatsCreateFormInputValues = {
    owner?: string;
    userId?: string;
    date?: string;
    dailyClicks?: number;
    dailySteps?: number;
    dailyCOEarned?: number;
    onlineTime?: number;
};
export declare type ActivityStatsCreateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    date?: ValidationFunction<string>;
    dailyClicks?: ValidationFunction<number>;
    dailySteps?: ValidationFunction<number>;
    dailyCOEarned?: ValidationFunction<number>;
    onlineTime?: ValidationFunction<number>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type ActivityStatsCreateFormOverridesProps = {
    ActivityStatsCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    date?: PrimitiveOverrideProps<TextFieldProps>;
    dailyClicks?: PrimitiveOverrideProps<TextFieldProps>;
    dailySteps?: PrimitiveOverrideProps<TextFieldProps>;
    dailyCOEarned?: PrimitiveOverrideProps<TextFieldProps>;
    onlineTime?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type ActivityStatsCreateFormProps = React.PropsWithChildren<{
    overrides?: ActivityStatsCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: ActivityStatsCreateFormInputValues) => ActivityStatsCreateFormInputValues;
    onSuccess?: (fields: ActivityStatsCreateFormInputValues) => void;
    onError?: (fields: ActivityStatsCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: ActivityStatsCreateFormInputValues) => ActivityStatsCreateFormInputValues;
    onValidate?: ActivityStatsCreateFormValidationValues;
} & React.CSSProperties>;
export default function ActivityStatsCreateForm(props: ActivityStatsCreateFormProps): React.ReactElement;
