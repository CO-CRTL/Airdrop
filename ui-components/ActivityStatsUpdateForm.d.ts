import * as React from "react";
import { GridProps, TextFieldProps } from "@aws-amplify/ui-react";
import { ActivityStats } from "./graphql/types";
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
export declare type ActivityStatsUpdateFormInputValues = {
    owner?: string;
    userId?: string;
    date?: string;
    dailyClicks?: number;
    dailySteps?: number;
    dailyCOEarned?: number;
    onlineTime?: number;
};
export declare type ActivityStatsUpdateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    date?: ValidationFunction<string>;
    dailyClicks?: ValidationFunction<number>;
    dailySteps?: ValidationFunction<number>;
    dailyCOEarned?: ValidationFunction<number>;
    onlineTime?: ValidationFunction<number>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type ActivityStatsUpdateFormOverridesProps = {
    ActivityStatsUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    date?: PrimitiveOverrideProps<TextFieldProps>;
    dailyClicks?: PrimitiveOverrideProps<TextFieldProps>;
    dailySteps?: PrimitiveOverrideProps<TextFieldProps>;
    dailyCOEarned?: PrimitiveOverrideProps<TextFieldProps>;
    onlineTime?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type ActivityStatsUpdateFormProps = React.PropsWithChildren<{
    overrides?: ActivityStatsUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    activityStats?: ActivityStats;
    onSubmit?: (fields: ActivityStatsUpdateFormInputValues) => ActivityStatsUpdateFormInputValues;
    onSuccess?: (fields: ActivityStatsUpdateFormInputValues) => void;
    onError?: (fields: ActivityStatsUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: ActivityStatsUpdateFormInputValues) => ActivityStatsUpdateFormInputValues;
    onValidate?: ActivityStatsUpdateFormValidationValues;
} & React.CSSProperties>;
export default function ActivityStatsUpdateForm(props: ActivityStatsUpdateFormProps): React.ReactElement;
