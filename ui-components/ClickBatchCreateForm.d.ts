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
export declare type ClickBatchCreateFormInputValues = {
    owner?: string;
    userId?: string;
    batchId?: string;
    clickCount?: number;
    startTime?: string;
    endTime?: string;
    isVerified?: boolean;
    verificationTime?: string;
    coEarned?: number;
};
export declare type ClickBatchCreateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    batchId?: ValidationFunction<string>;
    clickCount?: ValidationFunction<number>;
    startTime?: ValidationFunction<string>;
    endTime?: ValidationFunction<string>;
    isVerified?: ValidationFunction<boolean>;
    verificationTime?: ValidationFunction<string>;
    coEarned?: ValidationFunction<number>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type ClickBatchCreateFormOverridesProps = {
    ClickBatchCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    batchId?: PrimitiveOverrideProps<TextFieldProps>;
    clickCount?: PrimitiveOverrideProps<TextFieldProps>;
    startTime?: PrimitiveOverrideProps<TextFieldProps>;
    endTime?: PrimitiveOverrideProps<TextFieldProps>;
    isVerified?: PrimitiveOverrideProps<SwitchFieldProps>;
    verificationTime?: PrimitiveOverrideProps<TextFieldProps>;
    coEarned?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type ClickBatchCreateFormProps = React.PropsWithChildren<{
    overrides?: ClickBatchCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: ClickBatchCreateFormInputValues) => ClickBatchCreateFormInputValues;
    onSuccess?: (fields: ClickBatchCreateFormInputValues) => void;
    onError?: (fields: ClickBatchCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: ClickBatchCreateFormInputValues) => ClickBatchCreateFormInputValues;
    onValidate?: ClickBatchCreateFormValidationValues;
} & React.CSSProperties>;
export default function ClickBatchCreateForm(props: ClickBatchCreateFormProps): React.ReactElement;
