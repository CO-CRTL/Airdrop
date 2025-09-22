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
export declare type MiningVerificationCreateFormInputValues = {
    owner?: string;
    userId?: string;
    date?: string;
    isVerified?: boolean;
    adWatched?: boolean;
    verificationTime?: string;
    stepsCount?: number;
    clicksCount?: number;
    coEarned?: number;
    settlementStatus?: string;
    s3Key?: string;
    transactionHash?: string;
};
export declare type MiningVerificationCreateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    date?: ValidationFunction<string>;
    isVerified?: ValidationFunction<boolean>;
    adWatched?: ValidationFunction<boolean>;
    verificationTime?: ValidationFunction<string>;
    stepsCount?: ValidationFunction<number>;
    clicksCount?: ValidationFunction<number>;
    coEarned?: ValidationFunction<number>;
    settlementStatus?: ValidationFunction<string>;
    s3Key?: ValidationFunction<string>;
    transactionHash?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type MiningVerificationCreateFormOverridesProps = {
    MiningVerificationCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    date?: PrimitiveOverrideProps<TextFieldProps>;
    isVerified?: PrimitiveOverrideProps<SwitchFieldProps>;
    adWatched?: PrimitiveOverrideProps<SwitchFieldProps>;
    verificationTime?: PrimitiveOverrideProps<TextFieldProps>;
    stepsCount?: PrimitiveOverrideProps<TextFieldProps>;
    clicksCount?: PrimitiveOverrideProps<TextFieldProps>;
    coEarned?: PrimitiveOverrideProps<TextFieldProps>;
    settlementStatus?: PrimitiveOverrideProps<SelectFieldProps>;
    s3Key?: PrimitiveOverrideProps<TextFieldProps>;
    transactionHash?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type MiningVerificationCreateFormProps = React.PropsWithChildren<{
    overrides?: MiningVerificationCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: MiningVerificationCreateFormInputValues) => MiningVerificationCreateFormInputValues;
    onSuccess?: (fields: MiningVerificationCreateFormInputValues) => void;
    onError?: (fields: MiningVerificationCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: MiningVerificationCreateFormInputValues) => MiningVerificationCreateFormInputValues;
    onValidate?: MiningVerificationCreateFormValidationValues;
} & React.CSSProperties>;
export default function MiningVerificationCreateForm(props: MiningVerificationCreateFormProps): React.ReactElement;
