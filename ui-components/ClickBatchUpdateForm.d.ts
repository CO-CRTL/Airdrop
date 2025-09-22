import * as React from "react";
import { GridProps, SwitchFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
import { ClickBatch } from "./graphql/types";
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
export declare type ClickBatchUpdateFormInputValues = {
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
export declare type ClickBatchUpdateFormValidationValues = {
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
export declare type ClickBatchUpdateFormOverridesProps = {
    ClickBatchUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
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
export declare type ClickBatchUpdateFormProps = React.PropsWithChildren<{
    overrides?: ClickBatchUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    clickBatch?: ClickBatch;
    onSubmit?: (fields: ClickBatchUpdateFormInputValues) => ClickBatchUpdateFormInputValues;
    onSuccess?: (fields: ClickBatchUpdateFormInputValues) => void;
    onError?: (fields: ClickBatchUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: ClickBatchUpdateFormInputValues) => ClickBatchUpdateFormInputValues;
    onValidate?: ClickBatchUpdateFormValidationValues;
} & React.CSSProperties>;
export default function ClickBatchUpdateForm(props: ClickBatchUpdateFormProps): React.ReactElement;
