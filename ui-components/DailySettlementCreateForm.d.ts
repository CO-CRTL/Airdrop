import * as React from "react";
import { GridProps, SelectFieldProps, SwitchFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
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
export declare type DailySettlementCreateFormInputValues = {
    date?: string;
    totalUsers?: number;
    totalCOEarned?: number;
    settlementStatus?: string;
    s3Bucket?: string;
    s3Key?: string;
    transactionHash?: string;
    processedAt?: string;
    cardanoEpoch?: number;
    epochValidated?: boolean;
};
export declare type DailySettlementCreateFormValidationValues = {
    date?: ValidationFunction<string>;
    totalUsers?: ValidationFunction<number>;
    totalCOEarned?: ValidationFunction<number>;
    settlementStatus?: ValidationFunction<string>;
    s3Bucket?: ValidationFunction<string>;
    s3Key?: ValidationFunction<string>;
    transactionHash?: ValidationFunction<string>;
    processedAt?: ValidationFunction<string>;
    cardanoEpoch?: ValidationFunction<number>;
    epochValidated?: ValidationFunction<boolean>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type DailySettlementCreateFormOverridesProps = {
    DailySettlementCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    date?: PrimitiveOverrideProps<TextFieldProps>;
    totalUsers?: PrimitiveOverrideProps<TextFieldProps>;
    totalCOEarned?: PrimitiveOverrideProps<TextFieldProps>;
    settlementStatus?: PrimitiveOverrideProps<SelectFieldProps>;
    s3Bucket?: PrimitiveOverrideProps<TextFieldProps>;
    s3Key?: PrimitiveOverrideProps<TextFieldProps>;
    transactionHash?: PrimitiveOverrideProps<TextFieldProps>;
    processedAt?: PrimitiveOverrideProps<TextFieldProps>;
    cardanoEpoch?: PrimitiveOverrideProps<TextFieldProps>;
    epochValidated?: PrimitiveOverrideProps<SwitchFieldProps>;
} & EscapeHatchProps;
export declare type DailySettlementCreateFormProps = React.PropsWithChildren<{
    overrides?: DailySettlementCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: DailySettlementCreateFormInputValues) => DailySettlementCreateFormInputValues;
    onSuccess?: (fields: DailySettlementCreateFormInputValues) => void;
    onError?: (fields: DailySettlementCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: DailySettlementCreateFormInputValues) => DailySettlementCreateFormInputValues;
    onValidate?: DailySettlementCreateFormValidationValues;
} & React.CSSProperties>;
export default function DailySettlementCreateForm(props: DailySettlementCreateFormProps): React.ReactElement;
