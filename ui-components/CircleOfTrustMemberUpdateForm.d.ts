import * as React from "react";
import { GridProps, SwitchFieldProps, TextFieldProps } from "@aws-amplify/ui-react";
import { CircleOfTrustMember } from "./graphql/types";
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
export declare type CircleOfTrustMemberUpdateFormInputValues = {
    owner?: string;
    userId?: string;
    memberId?: string;
    memberName?: string;
    isOnline?: boolean;
    addedAt?: string;
};
export declare type CircleOfTrustMemberUpdateFormValidationValues = {
    owner?: ValidationFunction<string>;
    userId?: ValidationFunction<string>;
    memberId?: ValidationFunction<string>;
    memberName?: ValidationFunction<string>;
    isOnline?: ValidationFunction<boolean>;
    addedAt?: ValidationFunction<string>;
};
export declare type PrimitiveOverrideProps<T> = Partial<T> & React.DOMAttributes<HTMLDivElement>;
export declare type CircleOfTrustMemberUpdateFormOverridesProps = {
    CircleOfTrustMemberUpdateFormGrid?: PrimitiveOverrideProps<GridProps>;
    owner?: PrimitiveOverrideProps<TextFieldProps>;
    userId?: PrimitiveOverrideProps<TextFieldProps>;
    memberId?: PrimitiveOverrideProps<TextFieldProps>;
    memberName?: PrimitiveOverrideProps<TextFieldProps>;
    isOnline?: PrimitiveOverrideProps<SwitchFieldProps>;
    addedAt?: PrimitiveOverrideProps<TextFieldProps>;
} & EscapeHatchProps;
export declare type CircleOfTrustMemberUpdateFormProps = React.PropsWithChildren<{
    overrides?: CircleOfTrustMemberUpdateFormOverridesProps | undefined | null;
} & {
    id?: string;
    circleOfTrustMember?: CircleOfTrustMember;
    onSubmit?: (fields: CircleOfTrustMemberUpdateFormInputValues) => CircleOfTrustMemberUpdateFormInputValues;
    onSuccess?: (fields: CircleOfTrustMemberUpdateFormInputValues) => void;
    onError?: (fields: CircleOfTrustMemberUpdateFormInputValues, errorMessage: string) => void;
    onChange?: (fields: CircleOfTrustMemberUpdateFormInputValues) => CircleOfTrustMemberUpdateFormInputValues;
    onValidate?: CircleOfTrustMemberUpdateFormValidationValues;
} & React.CSSProperties>;
export default function CircleOfTrustMemberUpdateForm(props: CircleOfTrustMemberUpdateFormProps): React.ReactElement;
