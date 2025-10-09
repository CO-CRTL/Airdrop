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
    windowId?: string;
    startDate?: string;
    endDate?: string;
    isSettled?: boolean;
    totalPlayDistributed?: number;
    totalUsers?: number;
    totalPoolAda?: number;
    eligibleUserIds?: string[];
    settlementTimestamp?: string;
    settledAt?: string;
    cardanoEpoch?: number;
    epochValidated?: boolean;
};
export declare type SettlementWindowUpdateFormValidationValues = {
    windowId?: ValidationFunction<string>;
    startDate?: ValidationFunction<string>;
    endDate?: ValidationFunction<string>;
    isSettled?: ValidationFunction<boolean>;
    totalPlayDistributed?: ValidationFunction<number>;
    totalUsers?: ValidationFunction<number>;
    totalPoolAda?: ValidationFunction<number>;
    eligibleUserIds?: ValidationFunction<string>;
    settlementTimestamp?: ValidationFunction<string>;
    settledAt?: ValidationFunction<string>;
    cardanoEpoch?: ValidationFunction<number>;
    epochValidated?: ValidationFunction<boolean>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type SettlementWindowUpdateFormOverridesProps = {
    SettlementWindowUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    windowId?: PrimitiveOverrideProps<TextFieldProps>;
    startDate?: PrimitiveOverrideProps<TextFieldProps>;
    endDate?: PrimitiveOverrideProps<TextFieldProps>;
    isSettled?: PrimitiveOverrideProps<SwitchFieldProps>;
    totalPlayDistributed?: PrimitiveOverrideProps<TextFieldProps>;
    totalUsers?: PrimitiveOverrideProps<TextFieldProps>;
    totalPoolAda?: PrimitiveOverrideProps<TextFieldProps>;
    eligibleUserIds?: PrimitiveOverrideProps<TextFieldProps>;
    settlementTimestamp?: PrimitiveOverrideProps<TextFieldProps>;
    settledAt?: PrimitiveOverrideProps<TextFieldProps>;
    cardanoEpoch?: PrimitiveOverrideProps<TextFieldProps>;
    epochValidated?: PrimitiveOverrideProps<SwitchFieldProps>;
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
