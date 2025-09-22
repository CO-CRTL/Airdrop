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
export declare type CircleOfTrustMemberCreateFormInputValues = {
    owner?: string;
    userId?: string;
    memberId?: string;
    memberName?: string;
    isOnline?: boolean;
    addedAt?: string;
};
export declare type CircleOfTrustMemberCreateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    memberId?: ValidationFunction<string>;
    memberName?: ValidationFunction<string>;
    isOnline?: ValidationFunction<boolean>;
    addedAt?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type CircleOfTrustMemberCreateFormOverridesProps = {
    CircleOfTrustMemberCreateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    memberId?: PrimitiveOverrideProps<TextFieldProps>;
    memberName?: PrimitiveOverrideProps<TextFieldProps>;
    isOnline?: PrimitiveOverrideProps<SwitchFieldProps>;
    addedAt?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type CircleOfTrustMemberCreateFormProps = React.PropsWithChildren<{
    overrides?: CircleOfTrustMemberCreateFormOverridesProps | undefined | null;
} & {
    clearOnSuccess?: boolean;
    onSubmit?: (fields: CircleOfTrustMemberCreateFormInputValues) => CircleOfTrustMemberCreateFormInputValues;
    onSuccess?: (fields: CircleOfTrustMemberCreateFormInputValues) => void;
    onError?: (fields: CircleOfTrustMemberCreateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: CircleOfTrustMemberCreateFormInputValues) => CircleOfTrustMemberCreateFormInputValues;
    onValidate?: CircleOfTrustMemberCreateFormValidationValues;
} & React.CSSProperties>;
export default function CircleOfTrustMemberCreateForm(props: CircleOfTrustMemberCreateFormProps): React.ReactElement;
