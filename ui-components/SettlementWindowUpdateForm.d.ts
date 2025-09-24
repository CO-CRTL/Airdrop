import * as React from "react";
import { GridProps, SwitchFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
import { SettlementWindow } from "./graphql/types";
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
export declare type SettlementWindowUpdateFormInputValues = {
    id?: string;
    isSettled?: boolean;
    settledAt?: string;
    totalPoolAda?: number;
    eligibleUserIds?: string[];
};
export declare type SettlementWindowUpdateFormValidationValues = {
    id?: ValidationFunction<string>;
    isSettled?: ValidationFunction<boolean>;
    settledAt?: ValidationFunction<string>;
    totalPoolAda?: ValidationFunction<number>;
    eligibleUserIds?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type SettlementWindowUpdateFormOverridesProps = {
    SettlementWindowUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    id?: PrimitiveOverrideProps<TextFieldProps>;
    isSettled?: PrimitiveOverrideProps<SwitchFieldProps>;
    settledAt?: PrimitiveOverrideProps<TextFieldProps>;
    totalPoolAda?: PrimitiveOverrideProps<TextFieldProps>;
    eligibleUserIds?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type SettlementWindowUpdateFormProps = React.PropsWithChildren<{
    overrides?: SettlementWindowUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    settlementWindow?: SettlementWindow;
    onSubmit?: (fields: SettlementWindowUpdateFormInputValues) => SettlementWindowUpdateFormInputValues;
    onSuccess?: (fields: SettlementWindowUpdateFormInputValues) => void;
    onError?: (fields: SettlementWindowUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: SettlementWindowUpdateFormInputValues) => SettlementWindowUpdateFormInputValues;
    onValidate?: SettlementWindowUpdateFormValidationValues;
} & React.CSSProperties>;
export default function SettlementWindowUpdateForm(props: SettlementWindowUpdateFormProps): React.ReactElement;
