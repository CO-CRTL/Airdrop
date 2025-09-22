import * as React from "react";
import { GridProps, TextFieldProps } from "@aws-amplify/ui-react";
import { DailyStreak } from "./graphql/types";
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
export declare type DailyStreakUpdateFormInputValues = {
    owner?: string;
    userId?: string;
    currentStreak?: number;
    longestStreak?: number;
    lastActiveDate?: string;
    streakStartDate?: string;
};
export declare type DailyStreakUpdateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    currentStreak?: ValidationFunction<number>;
    longestStreak?: ValidationFunction<number>;
    lastActiveDate?: ValidationFunction<string>;
    streakStartDate?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type DailyStreakUpdateFormOverridesProps = {
    DailyStreakUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    currentStreak?: PrimitiveOverrideProps<TextFieldProps>;
    longestStreak?: PrimitiveOverrideProps<TextFieldProps>;
    lastActiveDate?: PrimitiveOverrideProps<TextFieldProps>;
    streakStartDate?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type DailyStreakUpdateFormProps = React.PropsWithChildren<{
    overrides?: DailyStreakUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    dailyStreak?: DailyStreak;
    onSubmit?: (fields: DailyStreakUpdateFormInputValues) => DailyStreakUpdateFormInputValues;
    onSuccess?: (fields: DailyStreakUpdateFormInputValues) => void;
    onError?: (fields: DailyStreakUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: DailyStreakUpdateFormInputValues) => DailyStreakUpdateFormInputValues;
    onValidate?: DailyStreakUpdateFormValidationValues;
} & React.CSSProperties>;
export default function DailyStreakUpdateForm(props: DailyStreakUpdateFormProps): React.ReactElement;
