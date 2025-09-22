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
export declare type DailyStreakCreateFormInputValues = {
    owner?: string;
    userId?: string;
    currentStreak?: number;
    longestStreak?: number;
    lastActiveDate?: string;
    streakStartDate?: string;
};
export declare type DailyStreakCreateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    currentStreak?: ValidationFunction<number>;
    longestStreak?: ValidationFunction<number>;
    lastActiveDate?: ValidationFunction<string>;
    streakStartDate?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type DailyStreakCreateFormOverridesProps = {
    DailyStreakCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    currentStreak?: PrimitiveOverrideProps<TextFieldProps>;
    longestStreak?: PrimitiveOverrideProps<TextFieldProps>;
    lastActiveDate?: PrimitiveOverrideProps<TextFieldProps>;
    streakStartDate?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type DailyStreakCreateFormProps = React.PropsWithChildren<{
    overrides?: DailyStreakCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: DailyStreakCreateFormInputValues) => DailyStreakCreateFormInputValues;
    onSuccess?: (fields: DailyStreakCreateFormInputValues) => void;
    onError?: (fields: DailyStreakCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: DailyStreakCreateFormInputValues) => DailyStreakCreateFormInputValues;
    onValidate?: DailyStreakCreateFormValidationValues;
} & React.CSSProperties>;
export default function DailyStreakCreateForm(props: DailyStreakCreateFormProps): React.ReactElement;
