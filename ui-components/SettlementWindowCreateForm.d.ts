import * as React from "react";
import { GridProps, SwitchFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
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
export declare type SettlementWindowCreateFormInputValues = {
    id?: string;
    isSettled?: boolean;
    settledAt?: string;
    totalPoolAda?: number;
    eligibleUserIds?: string[];
};
export declare type SettlementWindowCreateFormValidationValues = {
    id?: ValidationFunction<string>;
    isSettled?: ValidationFunction<boolean>;
    settledAt?: ValidationFunction<string>;
    totalPoolAda?: ValidationFunction<number>;
    eligibleUserIds?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type SettlementWindowCreateFormOverridesProps = {
    SettlementWindowCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    id?: PrimitiveOverrideProps<TextFieldProps>;
    isSettled?: PrimitiveOverrideProps<SwitchFieldProps>;
    settledAt?: PrimitiveOverrideProps<TextFieldProps>;
    totalPoolAda?: PrimitiveOverrideProps<TextFieldProps>;
    eligibleUserIds?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type SettlementWindowCreateFormProps = React.PropsWithChildren<{
    overrides?: SettlementWindowCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: SettlementWindowCreateFormInputValues) => SettlementWindowCreateFormInputValues;
    onSuccess?: (fields: SettlementWindowCreateFormInputValues) => void;
    onError?: (fields: SettlementWindowCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: SettlementWindowCreateFormInputValues) => SettlementWindowCreateFormInputValues;
    onValidate?: SettlementWindowCreateFormValidationValues;
} & React.CSSProperties>;
export default function SettlementWindowCreateForm(props: SettlementWindowCreateFormProps): React.ReactElement;
